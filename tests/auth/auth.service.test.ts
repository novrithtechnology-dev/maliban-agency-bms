import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors/app-error";
// ============================================
// MOCKS
// ============================================

const mocks = vi.hoisted(() => ({
  findUserWithRoleByEmail: vi.fn(),
  findLatestOtp: vi.fn(),
  replaceUserOtp: vi.fn(),
  incrementOtpAttempts: vi.fn(),
  consumeOtp: vi.fn(),
  createSession: vi.fn(),
  findPasswordResetToken: vi.fn(),
  createPasswordResetToken: vi.fn(),
  completePasswordReset: vi.fn(),
  revokeSession: vi.fn(),

  checkAndIncrementRateLimit: vi.fn(),

  generateOtp: vi.fn(),
  generateSecureToken: vi.fn(),
  hashToken: vi.fn(),
  verifyTokenHash: vi.fn(),
  hashPassword: vi.fn(),
  verifyPassword: vi.fn(),

  sendEmail: vi.fn(),
}));

// ============================================
// REPOSITORY MOCK
// ============================================

vi.mock("@/modules/auth/auth.repository", () => ({
  findUserWithRoleByEmail: mocks.findUserWithRoleByEmail,
  findLatestOtp: mocks.findLatestOtp,
  replaceUserOtp: mocks.replaceUserOtp,
  incrementOtpAttempts: mocks.incrementOtpAttempts,
  consumeOtp: mocks.consumeOtp,
  createSession: mocks.createSession,
  findPasswordResetToken: mocks.findPasswordResetToken,
  createPasswordResetToken: mocks.createPasswordResetToken,
  completePasswordReset: mocks.completePasswordReset,
  revokeSession: mocks.revokeSession,

  checkAndIncrementRateLimit: mocks.checkAndIncrementRateLimit,
}));

// ============================================
// UTILS MOCK
// ============================================

vi.mock("@/modules/auth/auth.utils", () => ({
  generateOtp: mocks.generateOtp,
  generateSecureToken: mocks.generateSecureToken,
  hashToken: mocks.hashToken,
  verifyTokenHash: mocks.verifyTokenHash,
  hashPassword: mocks.hashPassword,
  verifyPassword: mocks.verifyPassword,
}));

// ============================================
// RESEND MOCK
// ============================================

vi.mock("resend", () => ({
  Resend: class {
    emails = {
      send: mocks.sendEmail,
    };
  },
}));

// ============================================
// SERVICE IMPORTS
// ============================================

import {
  login,
  verifyOtp,
  resendOtp,
  forgotPassword,
  resetPassword,
  logout,
} from "@/modules/auth/auth.service";

// ============================================
// TEST DATA
// ============================================

const mockUser = {
  id: "user-001",
  username: "admin",
  email: "admin@example.com",
  passwordHash: "hashed-password",
  fullName: "System Administrator",
  isActive: true,
  roleId: "role-001",
  role: "ADMIN",
};

const mockOtp = {
  id: "otp-001",
  userId: "user-001",
  codeHash: "hashed-otp",
  expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  attempts: 0,
  consumedAt: null,
  invalidatedAt: null,
  createdAt: new Date(),
};

const mockSession = {
  id: "session-001",
  userId: "user-001",
  expiresAt: new Date(Date.now() + 86400000),
};

// ============================================
// SETUP
// ============================================

beforeEach(() => {
  vi.clearAllMocks();

  process.env.RESEND_API_KEY = "test-api-key";
  process.env.EMAIL_FROM = "test@example.com";
  process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";

  mocks.findUserWithRoleByEmail.mockResolvedValue(mockUser);

  mocks.generateOtp.mockReturnValue("123456");
  mocks.generateSecureToken.mockReturnValue("secure-test-token");
  mocks.hashToken.mockReturnValue("hashed-token");

  mocks.verifyPassword.mockResolvedValue(true);
  mocks.verifyTokenHash.mockReturnValue(true);

  mocks.hashPassword.mockResolvedValue("new-hashed-password");

  mocks.replaceUserOtp.mockResolvedValue(mockOtp);
  mocks.findLatestOtp.mockResolvedValue(mockOtp);

  mocks.incrementOtpAttempts.mockResolvedValue({
    ...mockOtp,
    attempts: 1,
  });

  mocks.consumeOtp.mockResolvedValue({
    ...mockOtp,
    consumedAt: new Date(),
  });

  mocks.createSession.mockResolvedValue(mockSession);

  mocks.sendEmail.mockResolvedValue({
    data: { id: "email-001" },
    error: null,
  });

  mocks.createPasswordResetToken.mockResolvedValue({
    id: "reset-001",
  });

  mocks.findPasswordResetToken.mockResolvedValue({
    id: "reset-001",
    userId: "user-001",
    tokenHash: "hashed-token",
    expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    usedAt: null,
  });

  mocks.completePasswordReset.mockResolvedValue({
    success: true,
    userId: "user-001",
  });

  mocks.revokeSession.mockResolvedValue({
    id: "session-001",
    revokedAt: new Date(),
  });

  // Rate limit default: allow requests
  mocks.checkAndIncrementRateLimit.mockResolvedValue({
    allowed: true,
    attempts: 1,
    blockedUntil: null,
  });
});

// ============================================
// LOGIN TESTS
// ============================================

describe("Auth Service - Login", () => {
    it("should create session immediately after valid credentials without OTP", async () => {
    const result = await login({
        email: "admin@example.com",
        password: "Password123",
        rememberMe: false,
    });

    expect(mocks.verifyPassword).toHaveBeenCalledWith(
        "Password123",
        "hashed-password",
    );

    expect(mocks.createSession).toHaveBeenCalled();

    expect(result.user.id).toBe("user-001");

    expect(result.sessionToken).toBe("secure-test-token");

    expect(mocks.generateOtp).not.toHaveBeenCalled();

    expect(mocks.replaceUserOtp).not.toHaveBeenCalled();

    expect(mocks.sendEmail).not.toHaveBeenCalled();
    });

  it("should reject incorrect password", async () => {
    mocks.verifyPassword.mockResolvedValue(false);

    await expect(
      login({
        email: "admin@example.com",
        password: "WrongPassword",
        rememberMe: false,
      })
    ).rejects.toMatchObject({
      code: "INVALID_CREDENTIALS",
      statusCode: 401,
    });

    expect(mocks.replaceUserOtp).not.toHaveBeenCalled();
  });

  it("should reject unknown user", async () => {
    mocks.findUserWithRoleByEmail.mockResolvedValue(null);

    await expect(
      login({
        email: "unknown@example.com",
        password: "Password123",
        rememberMe: false,
      })
    ).rejects.toBeInstanceOf(AppError);
  });

  it("should reject inactive user", async () => {
    mocks.findUserWithRoleByEmail.mockResolvedValue({
      ...mockUser,
      isActive: false,
    });

    await expect(
      login({
        email: "admin@example.com",
        password: "Password123",
        rememberMe: false,
      })
    ).rejects.toMatchObject({
      code: "ACCOUNT_DISABLED",
      statusCode: 403,
    });
  });

  it("should reject login when rate limit is exceeded", async () => {
    mocks.checkAndIncrementRateLimit.mockResolvedValue({
      allowed: false,
      attempts: 5,
      blockedUntil: new Date(Date.now() + 15 * 60 * 1000),
    });

    await expect(
      login({
        email: "admin@example.com",
        password: "Password123",
        rememberMe: false,
      })
    ).rejects.toMatchObject({
      code: "LOGIN_RATE_LIMIT",
      statusCode: 429,
    });

    expect(mocks.verifyPassword).not.toHaveBeenCalled();

    expect(mocks.replaceUserOtp).not.toHaveBeenCalled();

    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it("should check login rate limit before password verification", async () => {
    await login({
      email: "admin@example.com",
      password: "Password123",
      rememberMe: false,
    });

    expect(mocks.checkAndIncrementRateLimit).toHaveBeenCalled();

    expect(mocks.verifyPassword).toHaveBeenCalled();
  });
});

// ============================================
// OTP VERIFICATION TESTS
// ============================================

describe("Auth Service - OTP Verification", () => {
  it("should create session after valid OTP", async () => {
    const result = await verifyOtp({
      email: "admin@example.com",
      otp: "123456",
      rememberMe: false,
    });

    expect(mocks.verifyTokenHash).toHaveBeenCalledWith(
      "123456",
      "hashed-otp"
    );

    expect(mocks.consumeOtp).toHaveBeenCalledWith("otp-001");

    expect(mocks.createSession).toHaveBeenCalled();

    expect(result.user.id).toBe("user-001");

    expect(result.sessionToken).toBe("secure-test-token");
  });

  it("should reject incorrect OTP", async () => {
    mocks.verifyTokenHash.mockReturnValue(false);

    await expect(
      verifyOtp({
        email: "admin@example.com",
        otp: "999999",
        rememberMe: false,
      })
    ).rejects.toMatchObject({
      code: "INVALID_OTP",
      statusCode: 401,
    });

    expect(mocks.incrementOtpAttempts).toHaveBeenCalledWith(
      "otp-001"
    );

    expect(mocks.createSession).not.toHaveBeenCalled();
  });

  it("should reject expired or missing OTP", async () => {
    mocks.findLatestOtp.mockResolvedValue(null);

    await expect(
      verifyOtp({
        email: "admin@example.com",
        otp: "123456",
        rememberMe: false,
      })
    ).rejects.toMatchObject({
      code: "OTP_EXPIRED",
    });

    expect(mocks.createSession).not.toHaveBeenCalled();
  });

  it("should reject OTP that was already consumed", async () => {
    mocks.consumeOtp.mockResolvedValue(null);

    await expect(
      verifyOtp({
        email: "admin@example.com",
        otp: "123456",
        rememberMe: false,
      })
    ).rejects.toMatchObject({
      code: "INVALID_OTP",
    });

    expect(mocks.createSession).not.toHaveBeenCalled();
  });

  it("should reject OTP after maximum attempts", async () => {
    mocks.verifyTokenHash.mockReturnValue(false);

    mocks.incrementOtpAttempts.mockResolvedValue({
      ...mockOtp,
      attempts: 5,
    });

    await expect(
      verifyOtp({
        email: "admin@example.com",
        otp: "999999",
        rememberMe: false,
      })
    ).rejects.toMatchObject({
      code: "OTP_MAX_ATTEMPTS",
      statusCode: 429,
    });

    expect(mocks.createSession).not.toHaveBeenCalled();
  });
});

// ============================================
// RESEND OTP TESTS
// ============================================

describe("Auth Service - Resend OTP", () => {
  it("should generate and send a new OTP", async () => {
    const result = await resendOtp({
      email: "admin@example.com",
    });

    expect(mocks.checkAndIncrementRateLimit).toHaveBeenCalled();

    expect(mocks.replaceUserOtp).toHaveBeenCalled();

    expect(mocks.sendEmail).toHaveBeenCalled();

    expect(result.message).toBeDefined();
  });

  it("should reject resend when rate limit is exceeded", async () => {
    mocks.checkAndIncrementRateLimit.mockResolvedValue({
      allowed: false,
      attempts: 3,
      blockedUntil: new Date(Date.now() + 15 * 60 * 1000),
    });

    await expect(
      resendOtp({
        email: "admin@example.com",
      })
    ).rejects.toMatchObject({
      code: "OTP_RESEND_LIMIT",
      statusCode: 429,
    });

    expect(mocks.replaceUserOtp).not.toHaveBeenCalled();

    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it("should reject resend for unknown user", async () => {
    mocks.findUserWithRoleByEmail.mockResolvedValue(null);

    await expect(
      resendOtp({
        email: "unknown@example.com",
      })
    ).rejects.toMatchObject({
      code: "INVALID_OTP",
    });

    expect(mocks.replaceUserOtp).not.toHaveBeenCalled();
  });

  it("should reject resend for inactive user", async () => {
    mocks.findUserWithRoleByEmail.mockResolvedValue({
      ...mockUser,
      isActive: false,
    });

    await expect(
      resendOtp({
        email: "admin@example.com",
      })
    ).rejects.toMatchObject({
      code: "INVALID_OTP",
    });

    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });
});

// ============================================
// FORGOT PASSWORD TESTS
// ============================================

describe("Auth Service - Forgot Password", () => {
  it("should create reset token and send email", async () => {
    const result = await forgotPassword({
      email: "admin@example.com",
    });

    expect(mocks.createPasswordResetToken).toHaveBeenCalled();

    expect(mocks.sendEmail).toHaveBeenCalled();

    expect(result.message).toBeDefined();
  });

  it("should return generic response for unknown user", async () => {
    mocks.findUserWithRoleByEmail.mockResolvedValue(null);

    const result = await forgotPassword({
      email: "unknown@example.com",
    });

    expect(result.message).toBeDefined();

    expect(mocks.sendEmail).not.toHaveBeenCalled();

    expect(mocks.createPasswordResetToken).not.toHaveBeenCalled();
  });

  it("should return generic response for inactive user", async () => {
    mocks.findUserWithRoleByEmail.mockResolvedValue({
      ...mockUser,
      isActive: false,
    });

    const result = await forgotPassword({
      email: "admin@example.com",
    });

    expect(result.message).toBeDefined();

    expect(mocks.sendEmail).not.toHaveBeenCalled();

    expect(mocks.createPasswordResetToken).not.toHaveBeenCalled();
  });
});

// ============================================
// RESET PASSWORD TESTS
// ============================================

describe("Auth Service - Reset Password", () => {
  it("should update password using valid reset token", async () => {
    const result = await resetPassword({
      token: "valid-reset-token",
      password: "NewPassword123",
      confirmPassword: "NewPassword123",
    });

    expect(mocks.hashPassword).toHaveBeenCalledWith(
      "NewPassword123"
    );

    expect(mocks.completePasswordReset).toHaveBeenCalledWith({
      tokenId: "reset-001",
      userId: "user-001",
      passwordHash: "new-hashed-password",
    });

    expect(result.message).toBeDefined();
  });

  it("should reject invalid reset token", async () => {
    mocks.findPasswordResetToken.mockResolvedValue(null);

    await expect(
      resetPassword({
        token: "invalid-token",
        password: "NewPassword123",
        confirmPassword: "NewPassword123",
      })
    ).rejects.toMatchObject({
      code: "INVALID_RESET_TOKEN",
    });

    expect(mocks.completePasswordReset).not.toHaveBeenCalled();
  });

  it("should reject token consumed by another request", async () => {
    mocks.completePasswordReset.mockResolvedValue(null);

    await expect(
      resetPassword({
        token: "valid-reset-token",
        password: "NewPassword123",
        confirmPassword: "NewPassword123",
      })
    ).rejects.toMatchObject({
      code: "INVALID_RESET_TOKEN",
    });
  });
});

// ============================================
// LOGOUT TESTS
// ============================================

describe("Auth Service - Logout", () => {
  it("should revoke active session", async () => {
    const result = await logout("session-001");

    expect(mocks.revokeSession).toHaveBeenCalledWith(
      "session-001"
    );

    expect(result.message).toBeDefined();
  });

  it("should reject already revoked or missing session", async () => {
    mocks.revokeSession.mockResolvedValue(null);

    await expect(
      logout("invalid-session")
    ).rejects.toMatchObject({
      code: "SESSION_EXPIRED",
      statusCode: 401,
    });
  });
});
