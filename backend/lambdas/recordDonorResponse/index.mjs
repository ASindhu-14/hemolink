import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  UpdateCommand
} from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const db = DynamoDBDocumentClient.from(client);

const MATCHES_TABLE = process.env.MATCHES_TABLE;
const REQUESTS_TABLE = process.env.REQUESTS_TABLE;

export const handler = async (event) => {
  try {
    const body = typeof event.body === "string"
      ? JSON.parse(event.body || "{}")
      : event;

    const validationError = validate(body);
    if (validationError) {
      return makeResponse(400, { message: validationError });
    }

    const now = new Date().toISOString();

    const matchResult = await db.send(new GetCommand({
      TableName: MATCHES_TABLE,
      Key: {
        match_id: body.match_id
      }
    }));

    const match = matchResult.Item;

    if (!match) {
      return makeResponse(404, {
        message: "Match not found"
      });
    }

    await db.send(new UpdateCommand({
      TableName: MATCHES_TABLE,
      Key: {
        match_id: body.match_id
      },
      UpdateExpression: `
        SET response_status = :responseStatus,
            response_notes = :responseNotes,
            response_at = :responseAt,
            updated_at = :updatedAt
      `,
      ExpressionAttributeValues: {
        ":responseStatus": body.response_status,
        ":responseNotes": body.response_notes || "",
        ":responseAt": now,
        ":updatedAt": now
      }
    }));

    if (body.response_status === "accepted") {
      await db.send(new UpdateCommand({
        TableName: REQUESTS_TABLE,
        Key: {
          request_id: match.request_id
        },
        UpdateExpression: `
          SET #status = :status,
              accepted_match_id = :matchId,
              accepted_donor_user_id = :donorUserId,
              fulfilled_at = :fulfilledAt,
              updated_at = :updatedAt
        `,
        ExpressionAttributeNames: {
          "#status": "status"
        },
        ExpressionAttributeValues: {
          ":status": "matched",
          ":matchId": body.match_id,
          ":donorUserId": match.donor_user_id,
          ":fulfilledAt": now,
          ":updatedAt": now
        }
      }));
    }

    return makeResponse(200, {
      message: "Donor response recorded successfully",
      match_id: body.match_id,
      response_status: body.response_status
    });

  } catch (error) {
    console.error(error);

    return makeResponse(500, {
      message: "Internal server error",
      error: error.message
    });
  }
};

function validate(body) {
  if (!body.match_id) {
    return "match_id is required";
  }

  if (!body.response_status) {
    return "response_status is required";
  }

  const allowedStatuses = [
    "accepted",
    "declined",
    "no_response",
    "needs_callback",
    "unavailable"
  ];

  if (!allowedStatuses.includes(body.response_status)) {
    return "Invalid response_status";
  }

  return null;
}

function makeResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type,Authorization",
      "Access-Control-Allow-Methods": "OPTIONS,POST"
    },
    body: JSON.stringify(body)
  };
}