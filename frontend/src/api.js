const BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export class ApiError extends Error {
  constructor(status, body) {
    super(typeof body === "string" ? body : "Request failed");
    this.status = status;
    this.body = body;
  }
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch (networkErr) {
    throw new ApiError(0, "Could not reach the server. Is the backend running?");
  }

  if (response.status === 204) return null;

  let body = null;
  const text = await response.text();
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }

  if (!response.ok) {
    throw new ApiError(response.status, body);
  }
  return body;
}

export function listMeals({ date, tag, search, page } = {}) {
  const params = new URLSearchParams();
  if (date) params.set("date", date);
  if (tag) params.set("tag", tag);
  if (search) params.set("search", search);
  if (page) params.set("page", page);
  const qs = params.toString();
  return request(`/api/meals/${qs ? `?${qs}` : ""}`);
}

export function createMeal(payload) {
  return request("/api/meals/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deleteMeal(id) {
  return request(`/api/meals/${id}/`, { method: "DELETE" });
}

export function getSummary(date) {
  const params = new URLSearchParams();
  if (date) params.set("date", date);
  const qs = params.toString();
  return request(`/api/meals/summary/${qs ? `?${qs}` : ""}`);
}

export function getTrends(days = 7) {
  return request(`/api/meals/trends/?days=${days}`);
}
