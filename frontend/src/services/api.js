const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://127.0.0.1:3000";

export async function apiRequest(path, options = {}) {

  const headers = new Headers(options.headers);

  const token = sessionStorage.getItem(
    "warmconnect_token"
  );

  // Attach the authenticated session

  if (
    token &&
    !headers.has("Authorization") &&
    path !== "/auth/login" &&
    path !== "/auth/register"
  ) {

    headers.set(
      "Authorization",
      `Bearer ${token}`
    );

  }

  if (
    options.body != null &&
    !headers.has("Content-Type")
  ) {

    headers.set(
      "Content-Type",
      "application/json"
    );

  }

  const response = await fetch(

    `${API_BASE_URL}${path}`,

    {
      ...options,
      headers
    }

  );

  const data = await response.json();

  if (!response.ok || data.success === false) {

    const error = new Error(
      data.message || "API request failed"
    );

    error.status = response.status;

    throw error;

  }

  return data;

}