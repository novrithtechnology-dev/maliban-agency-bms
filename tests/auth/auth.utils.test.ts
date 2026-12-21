import { describe, expect, it } from "vitest";

import {
  generateOtp,
  generateSecureToken,
  hashPassword,
  hashToken,
  verifyPassword,
  verifyTokenHash,
} from "../../src/modules/auth/auth.utils";

describe("Auth Utilities", () => {
  describe("generateOtp", () => {
    it("generates a 6-digit OTP", () => {
      const otp = generateOtp();

      expect(otp).toMatch(/^\d{6}$/);
    });

    it("generates different OTPs across repeated calls", () => {
      const otps = new Set(
        Array.from({ length: 20 }, () => generateOtp())
      );

      expect(otps.size).toBeGreaterThan(1);
    });
  });

  describe("generateSecureToken", () => {
    it("generates a 64-character hexadecimal token", () => {
      const token = generateSecureToken();

      expect(token).toMatch(/^[a-f0-9]{64}$/);
    });

    it("generates unique tokens", () => {
      expect(generateSecureToken()).not.toBe(
        generateSecureToken()
      );
    });
  });

  describe("hashToken", () => {
    it("generates a SHA-256 hash", () => {
      const hash = hashToken("test-token");

      expect(hash).toMatch(/^[a-f0-9]{64}$/);
    });

    it("generates the same hash for the same token", () => {
      expect(hashToken("test-token")).toBe(
        hashToken("test-token")
      );
    });
  });

  describe("verifyTokenHash", () => {
    it("accepts a valid token and its hash", () => {
      const token = generateSecureToken();
      const hash = hashToken(token);

      expect(verifyTokenHash(token, hash)).toBe(true);
    });

    it("rejects an incorrect token", () => {
      const hash = hashToken("correct-token");

      expect(verifyTokenHash("wrong-token", hash)).toBe(false);
    });

    it("rejects an invalid stored hash", () => {
      expect(
        verifyTokenHash("test-token", "invalid-hash")
      ).toBe(false);
    });
  });

  describe("Password utilities", () => {
    it("hashes and verifies a password", async () => {
      const password = "SecurePassword123!";
      const hash = await hashPassword(password);

      expect(hash).not.toBe(password);
      expect(await verifyPassword(password, hash)).toBe(true);
    });

    it("rejects an incorrect password", async () => {
      const hash = await hashPassword("CorrectPassword123!");

      expect(
        await verifyPassword("WrongPassword123!", hash)
      ).toBe(false);
    });
  });
});