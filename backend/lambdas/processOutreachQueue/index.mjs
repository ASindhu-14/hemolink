import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  PutCommand,
  UpdateCommand
} from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const db = DynamoDBDocumentClient.from(client);

const MATCHES_TABLE = process.env.MATCHES_TABLE;
const NOTIFICATIONS_TABLE = process.env.NOTIFICATIONS_TABLE;

export const handler = async (event) => {
  console.log("Received SQS event:", JSON.stringify(event));

  for (const record of event.Records || []) {
    const message = JSON.parse(record.body);
    await processMessage(message);
  }

  return {
    statusCode: 200,
    body: JSON.stringify({
      message: "Outreach messages processed"
    })
  };
};

async function processMessage(message) {
  const now = new Date().toISOString();

  const notification = {
    notification_id: `notif_${crypto.randomUUID()}`,
    match_id: message.match_id,
    request_id: message.request_id,
    donor_user_id: message.donor_user_id,
    channel: "demo",
    recipient: message.donor_user_id,
    message: buildOutreachMessage(message),
    delivery_status: "sent",
    attempt_number: 1,
    provider: "demo",
    sent_at: now,
    created_at: now,
    updated_at: now
  };

  await db.send(new PutCommand({
    TableName: NOTIFICATIONS_TABLE,
    Item: notification
  }));

  await db.send(new UpdateCommand({
    TableName: MATCHES_TABLE,
    Key: {
      match_id: message.match_id
    },
    UpdateExpression: `
      SET latest_outreach_status = :status,
          latest_outreach_channel = :channel,
          latest_outreach_at = :sentAt,
          updated_at = :updatedAt
    `,
    ExpressionAttributeValues: {
      ":status": "sent",
      ":channel": "demo",
      ":sentAt": now,
      ":updatedAt": now
    }
  }));

  console.log("Notification created:", notification.notification_id);
}

function buildOutreachMessage(message) {
  return `Urgent blood request: ${message.blood_group} donor needed. Match score: ${message.match_score}. Please respond if available.`;
}