import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  UpdateCommand
} from "@aws-sdk/lib-dynamodb";
import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";

const dynamoClient = new DynamoDBClient({});
const db = DynamoDBDocumentClient.from(dynamoClient);
const sns = new SNSClient({});

const REQUESTS_TABLE = process.env.REQUESTS_TABLE;
const SNS_TOPIC_ARN = process.env.SNS_TOPIC_ARN;

export const handler = async (event) => {
  try {
    // Extract Cognito Authorizer claims (if configured)
    const authorizer = event.requestContext?.authorizer;
    const claims = authorizer?.claims || authorizer?.jwt?.claims;

    if (claims) {
      const userRole = claims["custom:role"];
      if (userRole !== "coordinator") {
        return makeResponse(403, {
          message: "Forbidden. Only coordinators can escalate blood requests."
        });
      }
      console.log(`Authorized escalation request by coordinator: sub=${claims.sub}, email=${claims.email}`);
    } else {
      console.warn("API Gateway Cognito Authorizer claims not detected. Skipping enforcement for local/dev run.");
    }

    const body = typeof event.body === "string"
      ? JSON.parse(event.body || "{}")
      : event;

    if (!body.request_id) {
      return makeResponse(400, {
        message: "request_id is required"
      });
    }

    const now = new Date().toISOString();

    const requestResult = await db.send(new GetCommand({
      TableName: REQUESTS_TABLE,
      Key: {
        request_id: body.request_id
      }
    }));

    const request = requestResult.Item;

    if (!request) {
      return makeResponse(404, {
        message: "Request not found"
      });
    }

    await db.send(new UpdateCommand({
      TableName: REQUESTS_TABLE,
      Key: {
        request_id: body.request_id
      },
      UpdateExpression: `
        SET #status = :status,
            escalation_status = :escalationStatus,
            escalation_reason = :reason,
            escalated_at = :escalatedAt,
            updated_at = :updatedAt
      `,
      ExpressionAttributeNames: {
        "#status": "status"
      },
      ExpressionAttributeValues: {
        ":status": "escalated",
        ":escalationStatus": "open",
        ":reason": body.reason || "Manual escalation",
        ":escalatedAt": now,
        ":updatedAt": now
      }
    }));

    if (SNS_TOPIC_ARN) {
      await sns.send(new PublishCommand({
        TopicArn: SNS_TOPIC_ARN,
        Subject: "HemoLink Critical Blood Request Escalated",
        Message: JSON.stringify({
          message: "Critical blood request escalated",
          request_id: body.request_id,
          blood_group: request.blood_group,
          urgency: request.urgency,
          hospital_name: request.hospital_name || "",
          reason: body.reason || "Manual escalation",
          escalated_at: now
        }, null, 2)
      }));
    }

    return makeResponse(200, {
      message: "Request escalated successfully",
      request_id: body.request_id,
      escalation_status: "open"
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
      "Access-Control-Allow-Methods": "OPTIONS,POST"
    },
    body: JSON.stringify(body)
  };
}