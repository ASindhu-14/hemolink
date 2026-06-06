import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  ScanCommand,
  UpdateCommand
} from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const db = DynamoDBDocumentClient.from(client);

const REQUESTS_TABLE = process.env.REQUESTS_TABLE;
const MATCHES_TABLE = process.env.MATCHES_TABLE;

export const handler = async () => {
  try {
    const now = new Date();

    const requestsResult = await db.send(new ScanCommand({
      TableName: REQUESTS_TABLE
    }));

    const matchesResult = await db.send(new ScanCommand({
      TableName: MATCHES_TABLE
    }));

    const requests = requestsResult.Items || [];
    const matches = matchesResult.Items || [];

    const updates = [];

    for (const request of requests) {
      if (request.status !== "active") continue;
      if (request.urgency !== "critical") continue;

      const createdAt = new Date(request.created_at);
      const ageMinutes = Math.floor((now - createdAt) / (1000 * 60));

      if (ageMinutes < 5) continue;

      const requestMatches = matches.filter((m) => m.request_id === request.request_id);
      const hasAccepted = requestMatches.some((m) => m.response_status === "accepted");

      if (hasAccepted) continue;

      await db.send(new UpdateCommand({
        TableName: REQUESTS_TABLE,
        Key: {
          request_id: request.request_id
        },
        UpdateExpression: `
          SET follow_up_needed = :needed,
              follow_up_reason = :reason,
              follow_up_checked_at = :checkedAt,
              updated_at = :updatedAt
        `,
        ExpressionAttributeValues: {
          ":needed": true,
          ":reason": "Critical request older than 5 minutes with no accepted donor",
          ":checkedAt": now.toISOString(),
          ":updatedAt": now.toISOString()
        }
      }));

      updates.push({
        request_id: request.request_id,
        reason: "Critical request older than 5 minutes with no accepted donor"
      });
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: "Follow-up checks completed",
        updates_count: updates.length,
        updates
      })
    };

  } catch (error) {
    console.error(error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        message: "Internal server error",
        error: error.message
      })
    };
  }
};