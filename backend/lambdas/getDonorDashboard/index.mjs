import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  ScanCommand
} from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const db = DynamoDBDocumentClient.from(client);

const DONORS_TABLE = process.env.DONORS_TABLE;
const MATCHES_TABLE = process.env.MATCHES_TABLE;
const REQUESTS_TABLE = process.env.REQUESTS_TABLE;
const NOTIFICATIONS_TABLE = process.env.NOTIFICATIONS_TABLE;
const DONATIONS_TABLE = process.env.DONATIONS_TABLE;

export const handler = async (event) => {
  try {
    const donorUserId =
      event.queryStringParameters?.donor_user_id ||
      event.donor_user_id;

    if (!donorUserId) {
      return makeResponse(400, {
        message: "donor_user_id is required"
      });
    }

    const donorResult = await db.send(new GetCommand({
      TableName: DONORS_TABLE,
      Key: {
        user_id: donorUserId
      }
    }));

    const donor = donorResult.Item;

    if (!donor) {
      return makeResponse(404, {
        message: "Donor not found"
      });
    }

    const matchesResult = await db.send(new ScanCommand({
      TableName: MATCHES_TABLE,
      FilterExpression: "donor_user_id = :donorUserId",
      ExpressionAttributeValues: {
        ":donorUserId": donorUserId
      }
    }));

    const notificationsResult = await db.send(new ScanCommand({
      TableName: NOTIFICATIONS_TABLE,
      FilterExpression: "donor_user_id = :donorUserId",
      ExpressionAttributeValues: {
        ":donorUserId": donorUserId
      }
    }));

    const donationsResult = await db.send(new ScanCommand({
      TableName: DONATIONS_TABLE,
      FilterExpression: "donor_user_id = :donorUserId",
      ExpressionAttributeValues: {
        ":donorUserId": donorUserId
      }
    }));

    const matches = matchesResult.Items || [];
    const notifications = notificationsResult.Items || [];
    const donations = donationsResult.Items || [];

    const requestIds = [...new Set(matches.map((m) => m.request_id).filter(Boolean))];

    const requests = [];

    for (const requestId of requestIds) {
      const requestResult = await db.send(new GetCommand({
        TableName: REQUESTS_TABLE,
        Key: {
          request_id: requestId
        }
      }));

      if (requestResult.Item) {
        requests.push(requestResult.Item);
      }
    }

    const requestById = Object.fromEntries(
      requests.map((request) => [request.request_id, request])
    );

    const matchingRequestsFeed = matches
      .filter((match) =>
        match.response_status === "pending" ||
        match.response_status === undefined
      )
      .map((match) => {
        const request = requestById[match.request_id];

        return {
          match_id: match.match_id,
          request_id: match.request_id,
          patient_name: request?.patient_name || request?.bridge_id || "Patient",
          hospital_name: request?.hospital_name || "Hospital not provided",
          blood_group: request?.blood_group || match.blood_group,
          urgency: request?.urgency || "normal",
          quantity_required: request?.quantity_required || 1,
          distance_km: match.distance_km || null,
          match_score: match.match_score || 0,
          response_status: match.response_status || "pending",
          explanation: match.explanation || "",
          created_at: match.created_at
        };
      })
      .sort((a, b) => {
        const urgencyRank = { critical: 3, urgent: 2, normal: 1 };
        return (urgencyRank[b.urgency] || 0) - (urgencyRank[a.urgency] || 0);
      });

    const donationHistory = donations
      .map((donation) => ({
        donation_id: donation.donation_id,
        date: donation.donation_date,
        patient_name: donation.patient_name || "Patient",
        hospital_name: donation.hospital_name || "",
        blood_group: donation.blood_group || donor.blood_group,
        status: donation.status || "verified"
      }))
      .sort((a, b) => new Date(b.date) - new Date(a.date));

    const totalCalls = Number(donor.total_calls || 0);
    const donationsCount = Number(donor.donations_count || donationHistory.length || 0);
    const callsToDonationRatio =
      totalCalls > 0 ? Number((donationsCount / totalCalls).toFixed(2)) : 0;

    const fatigueProtection = {
      active: true,
      reason: "HemoLink limits matching triggers to protect donors from fatigue.",
      max_requests_per_90_days: 1,
      current_pending_requests: matchingRequestsFeed.length
    };

    const summary = {
      donor_user_id: donorUserId,
      donor_name: donor.name || donor.full_name || donorUserId,
      blood_group: donor.blood_group,
      availability_status: donor.availability_status || donor.status || "available",
      role_status: donor.role_status || "active",
      total_matches: matches.length,
      pending_requests: matchingRequestsFeed.length,
      accepted_responses: matches.filter((m) => m.response_status === "accepted").length,
      declined_responses: matches.filter((m) => m.response_status === "declined").length,
      donations_count: donationsCount,
      total_calls: totalCalls,
      calls_to_donation_ratio: callsToDonationRatio,
      notifications_received: notifications.length,
      hemo_score: calculateHemoScore(donor, matches, donationHistory),
      reward_level: calculateRewardLevel(donationHistory.length)
    };

    return makeResponse(200, {
      message: "Donor dashboard fetched successfully",
      donor: {
        user_id: donor.user_id,
        name: donor.name || donor.full_name || donorUserId,
        blood_group: donor.blood_group,
        gender: donor.gender || "",
        latitude: donor.latitude,
        longitude: donor.longitude,
        availability_status: summary.availability_status,
        role_status: summary.role_status,
        eligibility_status: donor.eligibility_status || "eligible",
        next_eligible: donor.next_eligible || "",
        last_donation: donor.last_donation || ""
      },
      summary,
      matching_requests: matchingRequestsFeed,
      donation_history: donationHistory,
      fatigue_protection: fatigueProtection
    });

  } catch (error) {
    console.error(error);

    return makeResponse(500, {
      message: "Internal server error",
      error: error.message
    });
  }
};

function calculateHemoScore(donor, matches, donationHistory) {
  let score = 70;

  score += donationHistory.length * 5;

  const accepted = matches.filter((m) => m.response_status === "accepted").length;
  const declined = matches.filter((m) => m.response_status === "declined").length;

  score += accepted * 5;
  score -= declined * 3;

  if (donor.eligibility_status === "eligible") score += 10;
  if (donor.status === "available") score += 5;

  return Math.max(0, Math.min(100, score));
}

function calculateRewardLevel(donationCount) {
  if (donationCount >= 10) return "Gold Class";
  if (donationCount >= 5) return "Silver Class";
  if (donationCount >= 1) return "Bronze Class";
  return "New Donor";
}

function makeResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type,Authorization",
      "Access-Control-Allow-Methods": "OPTIONS,GET"
    },
    body: JSON.stringify(body)
  };
}