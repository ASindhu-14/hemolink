import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  ScanCommand
} from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const db = DynamoDBDocumentClient.from(client);

const REQUESTS_TABLE = process.env.REQUESTS_TABLE;

export const handler = async () => {
  try {
    const result = await db.send(new ScanCommand({
      TableName: REQUESTS_TABLE
    }));

    const requests = (result.Items || [])
      .filter((request) => request.status === "active")
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    return makeResponse(200, {
      message: "Active requests fetched successfully",
      count: requests.length,
      requests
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