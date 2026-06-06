import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  ScanCommand
} from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const db = DynamoDBDocumentClient.from(client);

const REQUESTS_TABLE = process.env.REQUESTS_TABLE;
const MATCHES_TABLE = process.env.MATCHES_TABLE;
const NOTIFICATIONS_TABLE = process.env.NOTIFICATIONS_TABLE;

export const handler = async (event) => {
  try {
    const requestId =
      event.queryStringParameters?.request_id ||
      event.request_id;

    if (!requestId) {
      return makeResponse(400, {
        message: "request_id is required"
      });
    }

    const requestResult = await db.send(new GetCommand({
      TableName: REQUESTS_TABLE,
      Key: {
        request_id: requestId
      }
    }));

    if (!requestResult.Item) {
      return makeResponse(404, {
        message: "Request not found"
      });
    }

    const matchesResult = await db.send(new ScanCommand({
      TableName: MATCHES_TABLE,
      FilterExpression: "request_id = :requestId",
      ExpressionAttributeValues: {
        ":requestId": requestId
      }
    }));

    const notificationsResult = await db.send(new ScanCommand({
      TableName: NOTIFICATIONS_TABLE,
      FilterExpression: "request_id = :requestId",
      ExpressionAttributeValues: {
        ":requestId": requestId
      }
    }));

    const matches = (matchesResult.Items || [])
      .sort((a, b) => Number(b.match_score || 0) - Number(a.match_score || 0));

    const notifications = (notificationsResult.Items || [])
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    return makeResponse(200, {
      message: "Request details fetched successfully",
      request: requestResult.Item,
      matches,
      notifications
    });

  } catch (error) {
    console.error(error);

    return makeResponse(500, {
      message: "Internal server error",
      error: error.message
    });
  }
};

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