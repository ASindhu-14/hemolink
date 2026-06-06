import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  UpdateCommand
} from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const db = DynamoDBDocumentClient.from(client);

const DONORS_TABLE = process.env.DONORS_TABLE;

export const handler = async (event) => {
  try {
    const body = typeof event.body === "string"
      ? JSON.parse(event.body || "{}")
      : event;

    const validationError = validate(body);
    if (validationError) {
      return makeResponse(400, {
        message: validationError
      });
    }

    const donorResult = await db.send(new GetCommand({
      TableName: DONORS_TABLE,
      Key: {
        user_id: body.donor_user_id
      }
    }));

    if (!donorResult.Item) {
      return makeResponse(404, {
        message: "Donor not found"
      });
    }

    const now = new Date().toISOString();

    const roleStatus = body.availability_status === "unavailable"
      ? "inactive"
      : "active";

    await db.send(new UpdateCommand({
      TableName: DONORS_TABLE,
      Key: {
        user_id: body.donor_user_id
      },
      UpdateExpression: `
        SET availability_status = :availabilityStatus,
            #status = :status,
            role_status = :roleStatus,
            inactive_reason = :inactiveReason,
            availability_updated_at = :updatedAt,
            updated_at = :updatedAt
      `,
      ExpressionAttributeNames: {
        "#status": "status"
      },
      ExpressionAttributeValues: {
        ":availabilityStatus": body.availability_status,
        ":status": body.availability_status,
        ":roleStatus": roleStatus,
        ":inactiveReason": body.reason || "",
        ":updatedAt": now
      }
    }));

    return makeResponse(200, {
      message: "Donor availability updated successfully",
      donor_user_id: body.donor_user_id,
      availability_status: body.availability_status,
      role_status: roleStatus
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
  if (!body.donor_user_id) {
    return "donor_user_id is required";
  }

  if (!body.availability_status) {
    return "availability_status is required";
  }

  const allowedStatuses = ["available", "busy", "unavailable"];

  if (!allowedStatuses.includes(body.availability_status)) {
    return "availability_status must be available, busy, or unavailable";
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