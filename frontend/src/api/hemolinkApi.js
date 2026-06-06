const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "API request failed");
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