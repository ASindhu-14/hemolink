import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  ScanCommand
} from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const db = DynamoDBDocumentClient.from(client);

const REQUESTS_TABLE = process.env.REQUESTS_TABLE;
const MATCHES_TABLE = process.env.MATCHES_TABLE;
const NOTIFICATIONS_TABLE = process.env.NOTIFICATIONS_TABLE;
const DONORS_TABLE = process.env.DONORS_TABLE;

export const handler = async () => {
  try {
    const [requestsResult, matchesResult, notificationsResult, donorsResult] =
      await Promise.all([
        scanTable(REQUESTS_TABLE),
        scanTable(MATCHES_TABLE),
        scanTable(NOTIFICATIONS_TABLE),
        scanTable(DONORS_TABLE)
      ]);

    const requests = requestsResult.Items || [];
    const matches = matchesResult.Items || [];
    const notifications = notificationsResult.Items || [];
    const donors = donorsResult.Items || [];

    const summary = {
      total_requests: requests.length,
      active_requests: requests.filter((r) => r.status === "active").length,
      matched_requests: requests.filter((r) => r.status === "matched").length,
      critical_requests: requests.filter((r) => r.urgency === "critical").length,

      total_donors: donors.length,
      available_donors: donors.filter((d) =>
        d.status === "available" || d.status === "active"
      ).length,

      total_matches: matches.length,
      pending_responses: matches.filter((m) => m.response_status === "pending").length,
      accepted_responses: matches.filter((m) => m.response_status === "accepted").length,
      declined_responses: matches.filter((m) => m.response_status === "declined").length,

      notifications_sent: notifications.filter((n) => n.delivery_status === "sent").length,
      notification_attempts: notifications.length,

      generated_at: new Date().toISOString()
    };

    return makeResponse(200, {
      message: "Dashboard summary generated successfully",
      summary
    });

  } catch (error) {
    console.error(error);

    return makeResponse(500, {
      message: "Internal server error",
      error: error.message
    });
  }
};

function scanTable(tableName) {
  return db.send(new ScanCommand({
    TableName: tableName
  }));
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