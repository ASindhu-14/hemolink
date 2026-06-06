import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  ScanCommand,
  UpdateCommand,
  PutCommand
} from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const db = DynamoDBDocumentClient.from(client);

const REQUESTS_TABLE = process.env.REQUESTS_TABLE || "Requests";
const MATCHES_TABLE = process.env.MATCHES_TABLE || "Matches";
const DONORS_TABLE = process.env.DONORS_TABLE || "Donors";
const NOTIFICATIONS_TABLE = process.env.NOTIFICATIONS_TABLE || "Notifications";

export const handler = async () => {
  try {
    const now = new Date();
    const timestamp = now.toISOString();
    const yearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    console.log("Starting runFollowUpChecks automation run at:", timestamp);

    // 1. Scan required tables
    const [requestsResult, matchesResult, donorsResult] = await Promise.all([
      db.send(new ScanCommand({ TableName: REQUESTS_TABLE })),
      db.send(new ScanCommand({ TableName: MATCHES_TABLE })),
      db.send(new ScanCommand({ TableName: DONORS_TABLE }))
    ]);

    const requests = requestsResult.Items || [];
    const matches = matchesResult.Items || [];
    const donors = donorsResult.Items || [];

    const criticalUpdates = [];
    const fatigueNotificationsCount = [];
    const reminderNotificationsCount = [];

    // --- SECTION A: Critical Request Escalations (Original Flow) ---
    for (const request of requests) {
      if (request.status !== "active") continue;
      if (request.urgency !== "critical") continue;

      const createdAt = new Date(request.created_at);
      const ageMinutes = Math.floor((now - createdAt) / (1000 * 60));

      if (ageMinutes < 5) continue; // Only flag critical requests older than 5 minutes

      const requestMatches = matches.filter((m) => m.request_id === request.request_id);
      const hasAccepted = requestMatches.some((m) => m.response_status === "accepted");

      if (hasAccepted) continue;

      console.log(`Critical Request ${request.request_id} has no accepted donor after 5+ mins. Flagging follow up.`);
      await db.send(new UpdateCommand({
        TableName: REQUESTS_TABLE,
        Key: { request_id: request.request_id },
        UpdateExpression: `
          SET follow_up_needed = :needed,
              follow_up_reason = :reason,
              follow_up_checked_at = :checkedAt,
              updated_at = :updatedAt
        `,
        ExpressionAttributeValues: {
          ":needed": true,
          ":reason": "Critical request older than 5 minutes with no accepted donor",
          ":checkedAt": timestamp,
          ":updatedAt": timestamp
        }
      }));

      criticalUpdates.push({
        request_id: request.request_id,
        reason: "Critical request older than 5 minutes with no accepted donor"
      });
    }

    // --- SECTION B: Donor Fatigue & Inactivity Sweep ("We Miss You" Alerts) ---
    console.log("Analyzing donor fatigue drift patterns...");
    for (const donor of donors) {
      // Ignore donors who explicitly set themselves as Busy or Unavailable
      if (donor.status === "Unavailable" || donor.status === "Busy") continue;

      // Calculate days since last donation (fallback to account creation date if they haven't donated yet)
      const benchmarkDateStr = donor.last_donation_date || donor.created_at;
      if (!benchmarkDateStr) continue;

      const benchmarkDate = new Date(benchmarkDateStr);
      const daysSinceLastActivity = Math.floor((now - benchmarkDate) / (1000 * 60 * 60 * 24));

      // Drift threshold: 120+ days since last activity/donation
      if (daysSinceLastActivity >= 120) {
        // Generate a deterministic notification ID to prevent sending multiple alerts in the same month
        const notificationId = `notif_miss_${donor.user_id}_${yearMonth}`;
        const messageText = `Hi ${donor.name}, we miss you at HemoLink! Your ${donor.blood_group} blood type is critical for supporting regular Thalassemia transfusions. If you are eligible to donate, please check active requests in your donor app dashboard.`;

        console.log(`Donor ${donor.user_id} (${donor.name}) flagged for fatigue drift (${daysSinceLastActivity} days inactive). Queuing notification.`);
        
        await db.send(new PutCommand({
          TableName: NOTIFICATIONS_TABLE,
          Item: {
            notification_id: notificationId,
            donor_user_id: donor.user_id,
            channel: "SMS/Email",
            message: messageText,
            delivery_status: "Pending",
            attempt_number: 1,
            sent_at: timestamp,
            type: "WeMissYou"
          }
        }));

        fatigueNotificationsCount.push(donor.user_id);
      }
    }

    // --- SECTION C: Transfusion Schedule Reminders (24-48h Before Appointment) ---
    console.log("Analyzing scheduled transfusions for upcoming reminders...");
    for (const request of requests) {
      // Verify the request is in "scheduled" state and has a scheduled date
      if (request.status !== "scheduled" || !request.scheduled_date) continue;

      const appointmentTime = new Date(request.scheduled_date);
      const hoursToAppointment = (appointmentTime - now) / (1000 * 60 * 60);

      // Verify the scheduled transfusion is within the 24 to 48 hours window
      if (hoursToAppointment >= 24 && hoursToAppointment <= 48) {
        // Fetch matches associated with this request
        const requestMatches = matches.filter((m) => m.request_id === request.request_id);
        const acceptedMatch = requestMatches.find((m) => m.response_status === "accepted");

        if (acceptedMatch) {
          const donorId = acceptedMatch.donor_user_id;
          
          // Generate a deterministic notification ID to prevent duplicate reminders for the same scheduled appointment
          const dateStr = request.scheduled_date.slice(0, 10); // extract date part (YYYY-MM-DD)
          const notificationId = `notif_remind_${request.request_id}_${dateStr}`;
          
          const messageText = `Reminder: Your scheduled blood donation for patient ${request.contact_name || 'Thalassemia patient'} is scheduled for tomorrow at ${request.hospital_name || 'the clinic'}. Please stay hydrated, eat well, and bring your ID! Thank you for saving a life.`;

          console.log(`Transfusion request ${request.request_id} scheduled in ${hoursToAppointment.toFixed(1)}h. Sending donor reminder.`);

          await db.send(new PutCommand({
            TableName: NOTIFICATIONS_TABLE,
            Item: {
              notification_id: notificationId,
              request_id: request.request_id,
              match_id: acceptedMatch.match_id,
              donor_user_id: donorId,
              channel: "SMS/Email",
              message: messageText,
              delivery_status: "Pending",
              attempt_number: 1,
              sent_at: timestamp,
              type: "TransfusionReminder"
            }
          }));

          reminderNotificationsCount.push(donorId);
        }
      }
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: "Automated cron/scheduler sweeps completed successfully.",
        critical_escalations_updated: criticalUpdates.length,
        fatigue_we_miss_you_sent: fatigueNotificationsCount.length,
        transfusion_reminders_sent: reminderNotificationsCount.length,
        details: {
          critical_updates: criticalUpdates,
          fatigue_recipients: fatigueNotificationsCount,
          reminder_recipients: reminderNotificationsCount
        }
      })
    };

  } catch (error) {
    console.error("Error running automated follow-up and engagement checks:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        message: "Internal server error during automated sweeps",
        error: error.message
      })
    };
  }
};