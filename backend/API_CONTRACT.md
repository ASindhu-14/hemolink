# HemoLink API Contract

Base URL:

https://la85u360gk.execute-api.us-east-1.amazonaws.com

## POST /requests

Creates a blood request.

Request body:

{
  "request_type": "emergency",
  "bridge_id": "bridge_002",
  "blood_group": "O+",
  "quantity_required": 2,
  "latitude": 12.9352,
  "longitude": 77.6245,
  "hospital_name": "City Hospital",
  "contact_name": "Anita",
  "contact_phone": "+916666666666",
  "source": "frontend",
  "notes": "Emergency request"
}

Returns:

{
  "message": "Blood request created successfully",
  "request": {
    "request_id": "req_..."
  }
}

## POST /matches/create

Creates matches for a request and queues outreach.

Request body:

{
  "request_id": "req_..."
}

Returns:

{
  "request_id": "req_...",
  "matches_created": 1,
  "matches": []
}

## POST /matches/response

Records donor response.

Request body:

{
  "match_id": "match_...",
  "response_status": "accepted",
  "response_notes": "Donor confirmed"
}

Allowed response_status:

accepted
declined
no_response
needs_callback
unavailable

## GET /dashboard/summary

Returns dashboard numbers.

## GET /requests/active

Returns active requests.