import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";

const ddbClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(ddbClient);

const USERS_TABLE = process.env.USERS_TABLE || "Users";
const DONORS_TABLE = process.env.DONORS_TABLE || "Donors";

export const handler = async (event) => {
  console.log("Post Confirmation Trigger Event:", JSON.stringify(event, null, 2));

  // The confirmation event provides userAttributes containing Cognito details
  const { sub, email, name, phone_number } = event.request.userAttributes;
  
  // Retrieve custom attributes configured in the User Pool
  const role = event.request.userAttributes["custom:role"] || "donor";
  const bloodGroup = event.request.userAttributes["custom:blood_group"] || "Unknown";
  const age = event.request.userAttributes["custom:age"] || "0";
  const hospital = event.request.userAttributes["custom:hospital"] || "";

  const timestamp = new Date().toISOString();

  try {
    // 1. Write the main profile record to the central Users table
    console.log(`Saving user profile for sub ${sub} to ${USERS_TABLE}...`);
    await docClient.send(new PutCommand({
      TableName: USERS_TABLE,
      Item: {
        user_id: sub,
        email,
        name,
        phone: phone_number,
        role,
        blood_group: bloodGroup,
        age: parseInt(age, 10),
        hospital,
        created_at: timestamp,
        updated_at: timestamp
      }
    }));

    // 2. If the user registration is for a Donor, also initialize their active status profile
    if (role === "donor") {
      console.log(`User ${sub} is a donor. Writing donor profile to ${DONORS_TABLE}...`);
      await docClient.send(new PutCommand({
        TableName: DONORS_TABLE,
        Item: {
          user_id: sub,
          name,
          email,
          phone: phone_number,
          blood_group: bloodGroup,
          age: parseInt(age, 10),
          status: "Available", // default availability status
          eligibility_status: "Eligible",
          latitude: 12.9716, // Default coordinating center lat (Bangalore example)
          longitude: 77.5946, // Default coordinating center lon
          donation_count: 0,
          hemo_score: 100, // Initial game score
          last_donation_date: null,
          created_at: timestamp,
          updated_at: timestamp
        }
      }));
    }

    console.log(`Successfully synced user profile for user_id ${sub}.`);
  } catch (error) {
    console.error("Error syncing Cognito user to DynamoDB:", error);
    // Note: In a PostConfirmation trigger, we return the event even if the DB write fails
    // to prevent blocking Cognito from completing the user's signup confirmation.
  }

  return event;
};
