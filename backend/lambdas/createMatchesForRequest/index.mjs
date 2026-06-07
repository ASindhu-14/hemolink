import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { SQSClient, SendMessageCommand } from "@aws-sdk/client-sqs";
import {
  DynamoDBDocumentClient,
  GetCommand,
  ScanCommand,
  PutCommand
} from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const db = DynamoDBDocumentClient.from(client);
const sqs = new SQSClient({});

const DONORS_TABLE = process.env.DONORS_TABLE;
const REQUESTS_TABLE = process.env.REQUESTS_TABLE;
const MATCHES_TABLE = process.env.MATCHES_TABLE;
const OUTREACH_QUEUE_URL = process.env.OUTREACH_QUEUE_URL;

export const handler = async (event) => {
  try {
    const body = typeof event.body === "string"
      ? JSON.parse(event.body)
      : event;

    const requestId = body.request_id;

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

    const request = requestResult.Item;

    if (!request) {
      return makeResponse(404, {
        message: "Request not found"
      });
    }

    const compatibleGroups = getCompatibleBloodGroups(request.blood_group);
    const expressionAttributeValues = {
      ":eligible": "eligible",
      ":available": "available",
      ":active": "active"
    };
    compatibleGroups.forEach((bg, idx) => {
      expressionAttributeValues[`:bg${idx}`] = bg;
    });
    const bgPlaceholders = compatibleGroups.map((_, idx) => `:bg${idx}`).join(", ");

    const donorResult = await db.send(new ScanCommand({
      TableName: DONORS_TABLE,
      FilterExpression: `blood_group IN (${bgPlaceholders}) AND eligibility_status = :eligible AND (#status = :available OR #status = :active)`,
      ExpressionAttributeNames: {
        "#status": "status"
      },
      ExpressionAttributeValues: expressionAttributeValues
    }));

    const donors = donorResult.Items || [];

    const compatibleMatches = [];
    for (const donor of donors) {
      const match = buildMatch(request, donor);
      if (match) {
        compatibleMatches.push(match);
      }
    }

    compatibleMatches.sort((a, b) => b.match_score - a.match_score);
    const topMatches = compatibleMatches.slice(0, 10);

    for (const match of topMatches) {
        await db.send(new PutCommand({
          TableName: MATCHES_TABLE,
          Item: match
        }));
      
        if (OUTREACH_QUEUE_URL) {
          await sqs.send(new SendMessageCommand({
            QueueUrl: OUTREACH_QUEUE_URL,
            MessageBody: JSON.stringify({
              type: "DONOR_OUTREACH",
              match_id: match.match_id,
              request_id: match.request_id,
              donor_user_id: match.donor_user_id,
              blood_group: match.blood_group,
              match_score: match.match_score,
              created_at: new Date().toISOString()
            })
          }));
        }
      }

    return makeResponse(200, {
      request_id: requestId,
      matches_created: topMatches.length,
      matches: topMatches
    });

  } catch (error) {
    console.error(error);

    return makeResponse(500, {
      message: "Internal server error",
      error: error.message
    });
  }
};

function buildMatch(request, donor) {
  if (!isBloodCompatible(request.blood_group, donor.blood_group)) {
    return null;
  }

  if (donor.eligibility_status && donor.eligibility_status !== "eligible") {
    return null;
  }

  if (donor.status && donor.status !== "available" && donor.status !== "active") {
    return null;
  }

  const distanceKm = calculateDistanceKm(
    Number(request.latitude),
    Number(request.longitude),
    Number(donor.latitude),
    Number(donor.longitude)
  );

  const distanceScore = Math.max(0, 30 - distanceKm);
  const eligibilityScore = 30;
  const compatibilityScore = 30;

  let urgencyScore = 5;
  if (request.urgency === "critical") urgencyScore = 10;
  if (request.urgency === "urgent") urgencyScore = 7;

  const isBridgeDonor =
    request.bridge_id &&
    donor.bridge_id &&
    request.bridge_id === donor.bridge_id;

  const bridgeRelationshipScore = isBridgeDonor ? 15 : 0;

  const matchScore = Math.min(
    100,
    Math.round(
      compatibilityScore +
      eligibilityScore +
      distanceScore +
      urgencyScore +
      bridgeRelationshipScore
    )
  );

  const now = new Date().toISOString();

  return {
    match_id: `match_${crypto.randomUUID()}`,
    request_id: request.request_id,
    donor_user_id: donor.user_id,
    bridge_id: request.bridge_id || donor.bridge_id || "unknown",
    blood_group: donor.blood_group,
    match_score: matchScore,
    distance_km: Number(distanceKm.toFixed(2)),
    eligibility_status: donor.eligibility_status || "eligible",
    donor_status: donor.status || "available",
    response_status: "pending",
    bridge_relationship: isBridgeDonor ? "assigned_bridge_donor" : "general_donor",
    bridge_priority: isBridgeDonor,
    explanation: isBridgeDonor
      ? "Blood group compatible, donor is eligible, nearby, and already linked as a bridge donor."
      : "Blood group compatible, donor is eligible, and distance score was calculated.",
    created_at: now,
    updated_at: now
  };
}

function isBloodCompatible(patientBloodGroup, donorBloodGroup) {
  const compatibility = {
    "O-": ["O-"],
    "O+": ["O-", "O+"],
    "A-": ["O-", "A-"],
    "A+": ["O-", "O+", "A-", "A+"],
    "B-": ["O-", "B-"],
    "B+": ["O-", "O+", "B-", "B+"],
    "AB-": ["O-", "A-", "B-", "AB-"],
    "AB+": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"]
  };

  return compatibility[patientBloodGroup]?.includes(donorBloodGroup) || false;
}

function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  if (!lat1 || !lon1 || !lat2 || !lon2) {
    return 999;
  }

  const earthRadiusKm = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
    Math.cos(toRadians(lat2)) *
    Math.sin(dLon / 2) *
    Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return earthRadiusKm * c;
}

function toRadians(value) {
  return value * Math.PI / 180;
}

function makeResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*"
    },
    body: JSON.stringify(body)
  };
}

function getCompatibleBloodGroups(patientBloodGroup) {
  const compatibility = {
    "O-": ["O-"],
    "O+": ["O-", "O+"],
    "A-": ["O-", "A-"],
    "A+": ["O-", "O+", "A-", "A+"],
    "B-": ["O-", "B-"],
    "B+": ["O-", "O+", "B-", "B+"],
    "AB-": ["O-", "A-", "B-", "AB-"],
    "AB+": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"]
  };
  return compatibility[patientBloodGroup] || [];
}