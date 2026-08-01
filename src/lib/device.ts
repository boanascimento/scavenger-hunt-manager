"use client";

/**
 * Client-side device UUID management.
 * Generates and persists a unique device identifier in localStorage.
 */

const DEVICE_UUID_KEY = "gincana_device_uuid";

/**
 * Gets the device UUID from localStorage, or generates a new one.
 */
export function getDeviceUuid(): string {
  if (typeof window === "undefined") return "";

  let uuid = localStorage.getItem(DEVICE_UUID_KEY);

  if (!uuid) {
    uuid = crypto.randomUUID();
    localStorage.setItem(DEVICE_UUID_KEY, uuid);
  }

  return uuid;
}

/**
 * Token storage key
 */
const TOKEN_KEY = "gincana_auth_token";

/**
 * Stores the authentication token in localStorage.
 */
export function setToken(token: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, token);
}

/**
 * Retrieves the authentication token from localStorage.
 */
export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

/**
 * Removes the authentication token from localStorage.
 */
export function clearToken(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
}

/**
 * Decodes the token payload on the client side (without verification).
 * Verification happens server-side; this is for UI display only.
 */
export function decodeTokenPayload(token: string): Record<string, unknown> | null {
  try {
    const [encodedPayload] = token.split(".");
    const json = atob(
      encodedPayload.replace(/-/g, "+").replace(/_/g, "/")
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}
