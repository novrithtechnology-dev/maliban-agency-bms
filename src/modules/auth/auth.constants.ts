export const AUTH_CONSTANTS = {
  OTP: {
    LENGTH: 6,
    EXPIRY_MINUTES: 5,
    MAX_ATTEMPTS: 5,
    RESEND_COOLDOWN_SECONDS: 60,
    MAX_RESEND_ATTEMPTS: 3,
  },

  SESSION: {
    DEFAULT_EXPIRY_DAYS: 1,
    REMEMBER_ME_EXPIRY_DAYS: 30,
    COOKIE_NAME: "bms_session",
  },

  PASSWORD: {
    MIN_LENGTH: 8,
    MAX_LENGTH: 128,
    BCRYPT_SALT_ROUNDS: 12,
  },

  RESET_PASSWORD: {
    TOKEN_EXPIRY_MINUTES: 15,
  },

  RATE_LIMIT: {
    LOGIN_MAX_ATTEMPTS: 5,
    LOGIN_WINDOW_MINUTES: 15,

    OTP_RESEND_MAX_ATTEMPTS: 3,
    OTP_RESEND_WINDOW_MINUTES: 15,
    OTP_RESEND_COOLDOWN_SECONDS: 60,
  },
} as const;

export const AUTH_MESSAGES = {
  LOGIN_SUCCESS: "OTP verification required.",
  INVALID_CREDENTIALS: "Invalid email or password.",
  ACCOUNT_DISABLED: "Your account is inactive.",
  INVALID_OTP: "Invalid verification code.",
  OTP_EXPIRED: "Verification code has expired.",
  OTP_MAX_ATTEMPTS: "Maximum OTP attempts exceeded.",
  OTP_SENT: "Verification code sent successfully.",
  OTP_RESENT: "A new verification code has been sent.",
  OTP_VERIFIED: "Authentication successful.",
  PASSWORD_RESET_SENT:
    "If an account exists, a password reset link will be sent.",
  PASSWORD_RESET_SUCCESS: "Password reset successfully.",
  INVALID_RESET_TOKEN: "Invalid or expired reset link.",
  SESSION_EXPIRED: "Your session has expired.",
  UNAUTHORIZED: "Authentication required.",
  LOGOUT_SUCCESS: "Logged out successfully.",
} as const;

export const AUTH_ROLES = {
  ADMIN: "ADMIN",
  MANAGER: "MANAGER",
  CASHIER: "CASHIER",
} as const;

export type AuthRole =
  (typeof AUTH_ROLES)[keyof typeof AUTH_ROLES];