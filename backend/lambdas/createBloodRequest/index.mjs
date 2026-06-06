import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  PutCommand
} from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const db = DynamoDBDocumentClient.from(client);

const REQUESTS_TABLE = process.env.REQUESTS_TABLE;

export const handler = async (event) => {
  try {
    const body = typeof event.body === "string"
      ? JSON.parse(event.body || "{}")
      : event;

    const validationError = validateRequest(body);
    if (validationError) {
      return makeResponse(400, {
        message: validationError
      });
    }

    const now = new Date().toISOString();

    const request = {
      request_id: `req_${crypto.randomUUID()}`,
      request_type: body.request_type,
      bridge_id: body.bridge_id || "manual",
      blood_group: body.blood_group,
      quantity_required: Number(body.quantity_required),
      latitude: Number(body.latitude),
      longitude: Number(body.longitude),
      hospital_name: body.hospital_name || "",
      contact_name: body.contact_name || "",
      contact_phone: body.contact_phone || "",
      urgency: calculateUrgency(body),
      status: "active",
      source: body.source || "manual",
      notes: body.notes || "",
      created_at: now,
      updated_at: now
    };

    if (body.last_transfusion) {
      request.last_transfusion = body.last_transfusion;
    }

    if (body.expected_next_transfusion) {
      request.expected_next_transfusion = body.expected_next_transfusion;
    }

    await db.send(new PutCommand({
      TableName: REQUESTS_TABLE,
      Item: request
    }));

    return makeResponse(201, {
      message: "Blood request created successfully",
      request
    });

  } catch (error) {
    console.error(error);

    return makeResponse(500, {
      message: "Internal server error",
      error: error.message
    });
  }
};

function validateRequest(body) {
  const requiredFields = [
    "request_type",
    "blood_group",
    "quantity_required",
    "latitude",
    "longitude"
  ];

  for (const field of requiredFields) {
    if (body[field] === undefined || body[field] === null || body[field] === "") {
      return `${field} is required`;
    }
  }

  const validRequestTypes = ["emergency", "scheduled", "manual"];
  if (!validRequestTypes.includes(body.request_type)) {
    return "request_type must be emergency, scheduled, or manual";
  }

  if (body.request_type === "scheduled" && !body.expected_next_transfusion) {
    return "expected_next_transfusion is required for scheduled requests";
  }

  return null;
}

function calculateUrgency(body) {
  if (body.request_type === "emergency") {
    return "critical";
  }

  if (!body.expected_next_transfusion) {
    return "urgent";
  }

  const today = new Date();
  const expectedDate = new Date(body.expected_next_transfusion);
  const diffMs = expectedDate - today;
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return "critical";
  if (diffDays <= 3) return "urgent";

  return "normal";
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