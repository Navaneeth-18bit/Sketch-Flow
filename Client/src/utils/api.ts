import axios from "axios";
import { auth } from "./firebase";

const configuredApiUrl = import.meta.env.VITE_API_URL;
const configuredSocketUrl = import.meta.env.VITE_WS_URL;

// Keep the .env value safe when it is missing or has a trailing slash.
// VITE_API_URL is expected to include the /api prefix.
export const API_URL = (
  typeof configuredApiUrl === "string" && configuredApiUrl.trim()
    ? configuredApiUrl.trim()
    : "/api"
).replace(/\/+$/, "");

export const SOCKET_URL = (
  typeof configuredSocketUrl === "string" && configuredSocketUrl.trim()
    ? configuredSocketUrl.trim().replace(/\/+$/, "")
    : new URL(API_URL, window.location.origin).origin
);

export const api = axios.create({
  baseURL: API_URL,
});

export const getNewSessionTitle = (): string => {
  const now = new Date();
  return `Session ${now.toLocaleDateString()} ${now.toLocaleTimeString()}.${String(now.getMilliseconds()).padStart(3, "0")}`;
};

export const getAuthHeaders = async (): Promise<{ Authorization: string } | null> => {
  const token = await auth.currentUser?.getIdToken();
  return token ? { Authorization: `Bearer ${token}` } : null;
};

export const requireAuthHeaders = async (): Promise<{ Authorization: string }> => {
  const headers = await getAuthHeaders();

  if (!headers) {
    throw new Error("You must be signed in to perform this action.");
  }

  return headers;
};
