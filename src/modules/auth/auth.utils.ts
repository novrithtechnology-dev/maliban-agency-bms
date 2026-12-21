import {
  createHash,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from "node:crypto";

import bcrypt from "bcryptjs";

import { AUTH_CONSTANTS } from "./auth.constants";

/**
 * Generate a cryptographically secure 6-digit OTP.
 */
export function generateOtp(): string {
  const length = AUTH_CONSTANTS.OTP.LENGTH;
  const max = Math.pow(10, length);

  return randomInt(0, max).toString().padStart(length, "0");
}

/**
 * Generate a cryptographically secure random token.
 */
export function generateSecureToken(): string {
  return randomBytes(32).toString("hex");
}

/**
 * Generate SHA-256 hash.
 */
export function hashToken(token: string): string {
  return createHash("sha256")
    .update(token, "utf8")
    .digest("hex");
}

/**
 * Compare two SHA-256 hashes safely.
 */
export function verifyTokenHash(
  token: string,
  storedHash: string
): boolean {
  const tokenHash = Buffer.from(hashToken(token), "hex");

  if (!/^[a-f0-9]{64}$/i.test(storedHash)) {
    return false;
  }

  const storedHashBuffer = Buffer.from(storedHash, "hex");

  return timingSafeEqual(tokenHash, storedHashBuffer);
}

/**
 * Hash user password using bcrypt.
 */
export async function hashPassword(
  password: string
): Promise<string> {
  return bcrypt.hash(
    password,
    AUTH_CONSTANTS.PASSWORD.BCRYPT_SALT_ROUNDS
  );
}

/**
 * Verify password against stored bcrypt hash.
 */
export async function verifyPassword(
  password: string,
  passwordHash: string
): Promise<boolean> {
  try {
    return await bcrypt.compare(password, passwordHash);
  } catch {
    return false;
  }
}