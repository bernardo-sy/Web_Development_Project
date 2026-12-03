const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

let authToken = null;

export function setToken(token) {
  authToken = token;
}

export async function api(path, { method = "GET", body, pinToken } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  if (pinToken) headers["x-pin-token"] = pinToken;

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = new Error(data.message || "Request failed");
    err.status = res.status;
    err.code = data.code;
    err.data = data;
    throw err;
  }
  return data;
}