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

    const requests = result.Items || [];

    const escalations = requests
      .filter((request) =>
        request.status === "escalated" ||
        request.escalation_status === "open" ||
        request.follow_up_needed === true
      )
      .sort((a, b) => new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at));

    return makeResponse(200, {
      message: "Escalation queue fetched successfully",
      count: escalations.length,
      escalations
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