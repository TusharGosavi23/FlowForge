
import { toast } from "react-toastify";

const API_BASE_URL = "http://localhost:8081";

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem("token");

  const headers = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error("Unauthorized. Please login again.");
    }

    const errorText = await response.text();
    let errorMessage = errorText || `API Error: ${response.status}`;

    try {
      const errorData = JSON.parse(errorText);
      errorMessage =
        errorData.message ||
        errorData.detail ||
        errorData.error ||
        errorText;
    } catch {
      // Keep original response text
    }

    if (
      response.status === 400 &&
      (errorMessage.toLowerCase().includes("assignee") ||
        errorMessage.toLowerCase().includes("not registered"))
    ) {
      toast.error("This email is not registered in FlowForge.");
    }

    throw new Error(errorMessage);
  }

  if (response.status === 204) {
    return null;
  }

  // Safely handle empty response bodies
  const responseText = await response.text();

  if (!responseText.trim()) {
    return null;
  }

  try {
    return JSON.parse(responseText);
  } catch {
    throw new Error("Server returned an invalid response.");
  }
}
