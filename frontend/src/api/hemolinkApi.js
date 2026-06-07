const API_BASE_URL = import.meta.env.DEV
  ? "/api"
  : (
      import.meta.env.VITE_API_BASE_URL ||
      "https://la85u360gk.execute-api.us-east-1.amazonaws.com"
    ).replace(/\/$/, "");

import { fetchAuthSession } from 'aws-amplify/auth';

async function apiRequest(path, options = {}) {
  let response;
  let authHeaders = {};

  if (window.isCognitoConfigured) {
    try {
      const session = await fetchAuthSession();
      const token = session.tokens?.idToken?.toString();
      if (token) {
        authHeaders["Authorization"] = `Bearer ${token}`;
      }
    } catch (err) {
      console.warn("No active Cognito authentication session or failed to fetch session:", err);
    }
  }

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        "Content-Type": "application/json",
        ...authHeaders,
        ...(options.headers || {})
      },
      ...options
    });
  } catch {
    throw new Error(
      "Could not reach the HemoLink API. Check the API Gateway CORS/OPTIONS configuration."
    );
  }

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : {};

  if (!response.ok) {
    throw new Error(data.message || `API request failed (${response.status})`);
  }

  return data;
}

export function createBloodRequest(payload) {
  return apiRequest("/requests", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function createMatchesForRequest(requestId) {
  return apiRequest("/matches/create", {
    method: "POST",
    body: JSON.stringify({
      request_id: requestId
    })
  });
}

export function recordDonorResponse(matchId, responseStatus, responseNotes = "") {
  return apiRequest("/matches/response", {
    method: "POST",
    body: JSON.stringify({
      match_id: matchId,
      response_status: responseStatus,
      response_notes: responseNotes
    })
  });
}

export function getDashboardSummary() {
  return apiRequest("/dashboard/summary");
}

export function getActiveRequests() {
  return apiRequest("/requests/active");
}

export function getDonorDashboard(donorUserId) {
  return apiRequest(`/donor/dashboard?donor_user_id=${encodeURIComponent(donorUserId)}`);
}

export function updateDonorAvailability(donorUserId, availabilityStatus, reason = "") {
  return apiRequest("/donor/availability", {
    method: "POST",
    body: JSON.stringify({
      donor_user_id: donorUserId,
      availability_status: String(availabilityStatus).toLowerCase(),
      reason
    })
  });
}

export function getRequestDetails(requestId) {
  return apiRequest(`/requests/${encodeURIComponent(requestId)}`);
}

export function getEscalationQueue() {
  return apiRequest("/escalation/queue");
}

export function escalateRequest(requestId) {
  return apiRequest("/requests/escalate", {
    method: "POST",
    body: JSON.stringify({
      request_id: requestId
    })
  });
}

export function runFollowUpChecks(requestId) {
  return apiRequest("/follow-ups/check", {
    method: "POST",
    body: JSON.stringify({
      request_id: requestId
    })
  });
}