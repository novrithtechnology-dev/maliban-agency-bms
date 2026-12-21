import { Resend } from "resend";

import {
  AUTH_CONSTANTS,
  AUTH_MESSAGES,
} from "./auth.constants";

import type {
  LoginInput,
  VerifyOtpInput,
  ForgotPasswordInput,
  ResetPasswordInput,
  AuthUser,
  AuthSession,
  AuthResult,
} from "./auth.types";

import {
  findUserWithRoleByEmail,
  findLatestOtp,
  replaceUserOtp,
  incrementOtpAttempts,
  consumeOtp,
  createSession,
  findPasswordResetToken,
  createPasswordResetToken,
  completePasswordReset,
  revokeSession,
} from "./auth.repository";

import {
  generateOtp,
  generateSecureToken,
  hashToken,
  verifyTokenHash,
  hashPassword,
  verifyPassword,
} from "./auth.utils";

import {
  checkAndIncrementRateLimit,
} from "./auth.repository";

import { AppError } from "@/lib/errors/app-error";

// ============================================
// ERROR HANDLING
// ============================================



// ============================================
// EMAIL
// ============================================

async function sendEmail(data: {
  to: string;
  subject: string;
  html: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    throw new Error("Email service configuration is missing.");
  }

  const resend = new Resend(apiKey);

  const { error } = await resend.emails.send({
    from,
    to: data.to,
    subject: data.subject,
    html: data.html,
  });

  if (error) {
    console.error("Email delivery failed:", error);
    throw new Error("Unable to send email.");
  }
}

async function sendOtpEmail(email: string, otp: string) {
  await sendEmail({
    to: email,
    subject: "Your BMS verification code",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto;">
        <h2>Sign-in verification</h2>
        <p>Use the following verification code to sign in.</p>
        <h1 style="letter-spacing: 8px;">${otp}</h1>
        <p>This code expires in ${AUTH_CONSTANTS.OTP.EXPIRY_MINUTES} minutes.</p>
        <p>If you did not request this code, please ignore this email.</p>
      </div>
    `,
  });
}

async function sendPasswordResetEmail(
  email: string,
  resetUrl: string
) {
  await sendEmail({
    to: email,
    subject: "Reset your BMS password",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto;">
        <h2>Password reset request</h2>
        <p>We received a request to reset your password.</p>
        <a href="${resetUrl}"
           style="display: inline-block; padding: 12px 20px; background: #1d4ed8; color: white; text-decoration: none; border-radius: 6px;">
          Reset Password
        </a>
        <p>This link expires in ${AUTH_CONSTANTS.RESET_PASSWORD.TOKEN_EXPIRY_MINUTES} minutes.</p>
        <p>If you did not request this change, ignore this email.</p>
      </div>
    `,
  });
}

// ============================================
// SESSION HELPERS
// ============================================

function getSessionExpiry(rememberMe: boolean): Date {
  const days = rememberMe
    ? AUTH_CONSTANTS.SESSION.REMEMBER_ME_EXPIRY_DAYS
    : AUTH_CONSTANTS.SESSION.DEFAULT_EXPIRY_DAYS;

  const expiresAt = new Date();

  expiresAt.setDate(expiresAt.getDate() + days);

  return expiresAt;
}

function mapAuthUser(user: {
  id: string;
  username: string;
  email: string | null;
  fullName: string;
  role: string;
}): AuthUser {
  if (!user.email) {
    throw new AppError(
      "User email address is not configured.",
      400,
      "EMAIL_NOT_CONFIGURED"
    );
  }

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
  };
}

// ============================================
// LOGIN
// ============================================

// export async function login(input: LoginInput) {
//   const user = await findUserWithRoleByEmail(input.email);

//   if (!user) {
//     throw new AuthServiceError(
//       AUTH_MESSAGES.INVALID_CREDENTIALS,
//       401,
//       "INVALID_CREDENTIALS"
//     );
//   }

//   if (!user.isActive) {
//     throw new AuthServiceError(
//       AUTH_MESSAGES.ACCOUNT_DISABLED,
//       403,
//       "ACCOUNT_DISABLED"
//     );
//   }

//   const passwordValid = await verifyPassword(
//     input.password,
//     user.passwordHash
//   );

//   if (!passwordValid) {
//     throw new AuthServiceError(
//       AUTH_MESSAGES.INVALID_CREDENTIALS,
//       401,
//       "INVALID_CREDENTIALS"
//     );
//   }

//   if (!user.email) {
//     throw new AuthServiceError(
//       "User email address is not configured.",
//       400,
//       "EMAIL_NOT_CONFIGURED"
//     );
//   }

//   const otp = generateOtp();

//   const otpHash = hashToken(otp);

//   const expiresAt = new Date(
//     Date.now() +
//       AUTH_CONSTANTS.OTP.EXPIRY_MINUTES * 60 * 1000
//   );

//   await replaceUserOtp(user.id, otpHash, expiresAt);

//   await sendOtpEmail(user.email, otp);

//   return {
//     requiresOtp: true as const,
//     email: user.email,
//     message: AUTH_MESSAGES.LOGIN_SUCCESS,
//   };
// }

export async function login(input: LoginInput): Promise<AuthResult> {
  const email = input.email.toLowerCase().trim();

  const user = await findUserWithRoleByEmail(email);

  // Rate limit
  const ipAddress = input.ipAddress ?? "unknown";

  const loginKeyHash = hashToken(`${email}:${ipAddress}`);

  const rateLimit = await checkAndIncrementRateLimit({
    scope: "LOGIN",
    keyHash: loginKeyHash,
    maxAttempts: AUTH_CONSTANTS.RATE_LIMIT.LOGIN_MAX_ATTEMPTS,
    windowMinutes: AUTH_CONSTANTS.RATE_LIMIT.LOGIN_WINDOW_MINUTES,
  });

  if (!rateLimit.allowed) {
    throw new AppError(
      "Too many login attempts. Please try again later.",
      429,
      "LOGIN_RATE_LIMIT",
    );
  }

  if (!user) {
    throw new AppError(
      AUTH_MESSAGES.INVALID_CREDENTIALS,
      401,
      "INVALID_CREDENTIALS",
    );
  }

  if (!user.isActive) {
    throw new AppError(
      AUTH_MESSAGES.ACCOUNT_DISABLED,
      403,
      "ACCOUNT_DISABLED",
    );
  }

  const passwordValid = await verifyPassword(
    input.password,
    user.passwordHash,
  );

  if (!passwordValid) {
    throw new AppError(
      AUTH_MESSAGES.INVALID_CREDENTIALS,
      401,
      "INVALID_CREDENTIALS",
    );
  }

  if (!user.email) {
    throw new AppError(
      "User email address is not configured.",
      400,
      "EMAIL_NOT_CONFIGURED",
    );
  }

  // Create session immediately after successful login
  const sessionToken = generateSecureToken();
  const sessionTokenHash = hashToken(sessionToken);
  const expiresAt = getSessionExpiry(input.rememberMe);

  const session = await createSession({
    userId: user.id,
    tokenHash: sessionTokenHash,
    expiresAt,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return {
    user: mapAuthUser(user),
    session: {
      id: session.id,
      userId: session.userId,
      expiresAt: session.expiresAt,
    },
    sessionToken,
  };
}

// ============================================
// VERIFY OTP
// ============================================

export async function verifyOtp(input: VerifyOtpInput) {
  const user = await findUserWithRoleByEmail(input.email);

  if (!user || !user.email) {
    throw new AppError(
      AUTH_MESSAGES.INVALID_OTP,
      401,
      "INVALID_OTP"
    );
  }

  if (!user.isActive) {
    throw new AppError(
      AUTH_MESSAGES.ACCOUNT_DISABLED,
      403,
      "ACCOUNT_DISABLED"
    );
  }

  const otpRecord = await findLatestOtp(user.id);

  if (!otpRecord) {
    throw new AppError(
      AUTH_MESSAGES.OTP_EXPIRED,
      401,
      "OTP_EXPIRED"
    );
  }

  const isValidOtp = verifyTokenHash(
    input.otp,
    otpRecord.codeHash
  );

  if (!isValidOtp) {
    const updatedOtp = await incrementOtpAttempts(otpRecord.id);

    if (!updatedOtp) {
      throw new AppError(
        AUTH_MESSAGES.OTP_MAX_ATTEMPTS,
        429,
        "OTP_MAX_ATTEMPTS"
      );
    }

    if (
      updatedOtp.attempts >=
      AUTH_CONSTANTS.OTP.MAX_ATTEMPTS
    ) {
      throw new AppError(
        AUTH_MESSAGES.OTP_MAX_ATTEMPTS,
        429,
        "OTP_MAX_ATTEMPTS"
      );
    }

    throw new AppError(
      AUTH_MESSAGES.INVALID_OTP,
      401,
      "INVALID_OTP"
    );
  }

  // Consume OTP before creating the session.
  // Conditional update prevents reusing the same OTP.
  const consumedOtp = await consumeOtp(otpRecord.id);

  if (!consumedOtp) {
    throw new AppError(
      AUTH_MESSAGES.INVALID_OTP,
      401,
      "INVALID_OTP"
    );
  }

  const sessionToken = generateSecureToken();
  const sessionTokenHash = hashToken(sessionToken);
  const expiresAt = getSessionExpiry(input.rememberMe);

  const session = await createSession({
    userId: user.id,
    tokenHash: sessionTokenHash,
    expiresAt,
  });

  return {
    user: mapAuthUser(user),
    session: {
      id: session.id,
      userId: session.userId,
      expiresAt: session.expiresAt,
    } satisfies AuthSession,
    sessionToken,
  };
}

// ============================================
// RESEND OTP
// ============================================

// export async function resendOtp(input: {
//   email: string;
// }) {
//   const user = await findUserWithRoleByEmail(input.email);

//   if (!user || !user.email || !user.isActive) {
//     throw new AuthServiceError(
//       AUTH_MESSAGES.INVALID_OTP,
//       400,
//       "INVALID_OTP"
//     );
//   }

//   const otp = generateOtp();
//   const otpHash = hashToken(otp);

//   const expiresAt = new Date(
//     Date.now() +
//       AUTH_CONSTANTS.OTP.EXPIRY_MINUTES * 60 * 1000
//   );

//   await replaceUserOtp(user.id, otpHash, expiresAt);

//   await sendOtpEmail(user.email, otp);

//   return {
//     message: AUTH_MESSAGES.OTP_RESENT,
//   };
// }

export async function resendOtp(input: {
  email: string;
}) {
  const user = await findUserWithRoleByEmail(
    input.email.toLowerCase().trim()
  );

  if (!user || !user.email || !user.isActive) {
    throw new AppError(
      AUTH_MESSAGES.INVALID_OTP,
      400,
      "INVALID_OTP"
    );
  }

  const keyHash = hashToken(user.id);

  const rateLimit = await checkAndIncrementRateLimit({
    scope: "OTP_RESEND",
    keyHash,
    maxAttempts:
      AUTH_CONSTANTS.RATE_LIMIT.OTP_RESEND_MAX_ATTEMPTS,
    windowMinutes:
      AUTH_CONSTANTS.RATE_LIMIT.OTP_RESEND_WINDOW_MINUTES,
  });

  if (!rateLimit.allowed) {
    throw new AppError(
      "Too many OTP resend requests. Please try again later.",
      429,
      "OTP_RESEND_LIMIT",
    );
  }

  const otp = generateOtp();
  const otpHash = hashToken(otp);

  const expiresAt = new Date(
    Date.now() +
      AUTH_CONSTANTS.OTP.EXPIRY_MINUTES * 60 * 1000
  );

  await replaceUserOtp(user.id, otpHash, expiresAt);

  await sendOtpEmail(user.email, otp);

  return {
    message: AUTH_MESSAGES.OTP_RESENT,
  };
}

// ============================================
// FORGOT PASSWORD
// ============================================

export async function forgotPassword(
  input: ForgotPasswordInput
) {
  const genericResponse = {
    message: AUTH_MESSAGES.PASSWORD_RESET_SENT,
  };

  const user = await findUserWithRoleByEmail(input.email);

  // Do not reveal whether the account exists.
  if (!user || !user.email || !user.isActive) {
    return genericResponse;
  }

  const rawToken = generateSecureToken();
  const tokenHash = hashToken(rawToken);

  const expiresAt = new Date(
    Date.now() +
      AUTH_CONSTANTS.RESET_PASSWORD.TOKEN_EXPIRY_MINUTES *
        60 *
        1000
  );

  await createPasswordResetToken(
    user.id,
    tokenHash,
    expiresAt
  );

  const appUrl = process.env.NEXT_PUBLIC_APP_URL;

  if (!appUrl) {
    throw new Error("NEXT_PUBLIC_APP_URL is not configured.");
  }

  const resetUrl = new URL(
    `/reset-password?token=${encodeURIComponent(rawToken)}`,
    appUrl
  ).toString();

  await sendPasswordResetEmail(user.email, resetUrl);

  return genericResponse;
}

// ============================================
// RESET PASSWORD
// ============================================

export async function resetPassword(
  input: ResetPasswordInput
) {
  const tokenHash = hashToken(input.token);

  const resetToken = await findPasswordResetToken(tokenHash);

  if (!resetToken) {
    throw new AppError(
      AUTH_MESSAGES.INVALID_RESET_TOKEN,
      400,
      "INVALID_RESET_TOKEN"
    );
  }

  const passwordHash = await hashPassword(input.password);

  const result = await completePasswordReset({
    tokenId: resetToken.id,
    userId: resetToken.userId,
    passwordHash,
  });

  if (!result) {
    throw new AppError(
      AUTH_MESSAGES.INVALID_RESET_TOKEN,
      400,
      "INVALID_RESET_TOKEN"
    );
  }

  return {
    message: AUTH_MESSAGES.PASSWORD_RESET_SUCCESS,
  };
}

// ============================================
// LOGOUT
// ============================================

export async function logout(sessionId: string) {
  const revokedSession = await revokeSession(sessionId);

  if (!revokedSession) {
    throw new AppError(
      AUTH_MESSAGES.SESSION_EXPIRED,
      401,
      "SESSION_EXPIRED"
    );
  }

  return {
    message: AUTH_MESSAGES.LOGOUT_SUCCESS,
  };
}