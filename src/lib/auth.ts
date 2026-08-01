import { createHmac, randomUUID } from "crypto";
import type { AuthToken, TokenPayload } from "./types";

// Secret key from environment variable
const SECRET_KEY = process.env.HMAC_SECRET || "gincana-secret-default-change-me";

// Token expiration: 30 days (for camp events)
const TOKEN_EXPIRY_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Generates an HMAC-SHA256 signature for the given data.
 */
function sign(data: string): string {
  return createHmac("sha256", SECRET_KEY).update(data).digest("hex");
}

/**
 * Creates an authentication token (HMAC-SHA256 signed).
 * Associates user_id with device_uuid for device-level security.
 */
export function createToken(payload: TokenPayload): string {
  const now = Date.now();
  const tokenData: AuthToken = {
    ...payload,
    iat: now,
    exp: now + TOKEN_EXPIRY_MS,
  };

  const jsonPayload = JSON.stringify(tokenData);
  const encodedPayload = Buffer.from(jsonPayload).toString("base64url");
  const signature = sign(encodedPayload);

  return `${encodedPayload}.${signature}`;
}

/**
 * Verifies and decodes an authentication token.
 * Returns null if the token is invalid, expired, or tampered with.
 */
export function verifyToken(token: string): AuthToken | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;

    const [encodedPayload, signature] = parts;

    // Verify signature
    const expectedSignature = sign(encodedPayload);
    if (signature !== expectedSignature) return null;

    // Decode payload
    const jsonPayload = Buffer.from(encodedPayload, "base64url").toString("utf-8");
    const decoded: AuthToken = JSON.parse(jsonPayload);

    // Check expiration
    if (Date.now() > decoded.exp) return null;

    return decoded;
  } catch {
    return null;
  }
}

/**
 * Validates that a token belongs to the expected device.
 */
export function validateDevice(token: AuthToken, deviceUuid: string): boolean {
  return token.device_uuid === deviceUuid;
}

/**
 * Generates a deterministic device UUID using crypto.
 * This runs on the server; client-side UUID is generated separately.
 */
export function generateDeviceUuid(): string {
  return randomUUID();
}

/**
 * Hashes a challenge ID with a secret for QR Code generation.
 * Used for surprise challenge QR codes.
 */
export function hashDesafio(desafioId: string, secret?: string): string {
  const key = secret || SECRET_KEY;
  return createHmac("sha256", key).update(desafioId).digest("hex").slice(0, 16);
}

/**
 * Verifies a PIN against the stored admin PIN.
 */
export function verifyPin(inputPin: string, storedPin: string): boolean {
  // Constant-time comparison to prevent timing attacks
  if (inputPin.length !== storedPin.length) return false;

  let result = 0;
  for (let i = 0; i < inputPin.length; i++) {
    result |= inputPin.charCodeAt(i) ^ storedPin.charCodeAt(i);
  }
  return result === 0;
}
