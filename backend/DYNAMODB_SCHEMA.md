# DynamoDB Schema

## Donors

Partition key:

user_id

Important fields:

blood_group
latitude
longitude
eligibility_status
status

## Requests

Partition key:

request_id

Important fields:

request_type
bridge_id
blood_group
quantity_required
latitude
longitude
urgency
status
created_at
updated_at

## Matches

Partition key:

match_id

Important fields:

request_id
donor_user_id
match_score
distance_km
response_status
latest_outreach_status

## Notifications

Partition key:

notification_id

Important fields:

match_id
request_id
donor_user_id
channel
delivery_status
attempt_number
sent_at