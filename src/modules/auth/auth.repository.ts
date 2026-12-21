import { db } from "@/prisma/db";

const OTP_MAX_ATTEMPTS = 5;

// ============================================
// USER
// ============================================

export async function findUserByEmail(email: string) {
  return db.orm.public.User
    .where({ email: email.toLowerCase() })
    .first();
}

export async function findUserById(userId: string) {
  return db.orm.public.User
    .where({ id: userId })
    .first();
}

export async function findUserWithRoleById(userId: string) {
  const user = await db.orm.public.User
    .where({ id: userId })
    .first();

  if (!user) return null;

  const role = await db.orm.public.Role
    .where({ id: user.roleId })
    .first();

  if (!role) return null;

  return {
    ...user,
    role: role.name,
  };
}

export async function findUserWithRoleByEmail(email: string) {
  const user = await findUserByEmail(email);

  if (!user) return null;

  const role = await db.orm.public.Role
    .where({ id: user.roleId })
    .first();

  if (!role) return null;

  return {
    ...user,
    role: role.name,
  };
}

export async function updateUserPassword(
  userId: string,
  passwordHash: string
) {
  return db.orm.public.User
    .where({ id: userId })
    .updateFirst({ passwordHash });
}

// ============================================
// OTP
// ============================================


export async function createOtp(
  userId: string,
  codeHash: string,
  expiresAt: Date
) {
  return db.orm.public.UserOtp.create({
    userId,
    codeHash,
    expiresAt,
  });
}

export async function replaceUserOtp(
  userId: string,
  codeHash: string,
  expiresAt: Date
) {
  return db.transaction(async (tx) => {
    await tx.orm.public.UserOtp
      .where({ userId })
      .where((otp) => otp.consumedAt.isNull())
      .where((otp) => otp.invalidatedAt.isNull())
      .updateAll({
        invalidatedAt: new Date(),
      });

    return tx.orm.public.UserOtp.create({
      userId,
      codeHash,
      expiresAt,
    });
  });
}

export async function findLatestOtp(userId: string) {
  const now = new Date();

  return db.orm.public.UserOtp
    .where({ userId })
    .where((otp) => otp.consumedAt.isNull())
    .where((otp) => otp.invalidatedAt.isNull())
    .where((otp) => otp.expiresAt.gt(now))
    .where((otp) => otp.attempts.lt(OTP_MAX_ATTEMPTS))
    .orderBy((otp) => otp.createdAt.desc())
    .first();
}

export async function invalidatePreviousOtps(userId: string) {
  return db.orm.public.UserOtp
    .where({ userId })
    .where((otp) => otp.consumedAt.isNull())
    .where((otp) => otp.invalidatedAt.isNull())
    .updateAll({
      invalidatedAt: new Date(),
    });
}

export async function incrementOtpAttempts(otpId: string) {
  const now = new Date();

  return db.orm.public.UserOtp
    .where({ id: otpId })
    .where((otp) => otp.consumedAt.isNull())
    .where((otp) => otp.invalidatedAt.isNull())
    .where((otp) => otp.expiresAt.gt(now))
    .where((otp) => otp.attempts.lt(OTP_MAX_ATTEMPTS))
    .updateFirst((otp, { fns }) => ({
      attempts: fns.raw`(${otp.attempts} + 1)`.returns("pg/int4@1"),
    }));
}

export async function consumeOtp(otpId: string) {
  const now = new Date();

  return db.orm.public.UserOtp
    .where({ id: otpId })
    .where((otp) => otp.consumedAt.isNull())
    .where((otp) => otp.invalidatedAt.isNull())
    .where((otp) => otp.expiresAt.gt(now))
    .where((otp) => otp.attempts.lt(OTP_MAX_ATTEMPTS))
    .updateFirst({
      consumedAt: now,
    });
}

// ============================================
// PASSWORD RESET
// ============================================

export async function createPasswordResetToken(
  userId: string,
  tokenHash: string,
  expiresAt: Date
) {
  return db.orm.public.PasswordResetToken.create({
    userId,
    tokenHash,
    expiresAt,
  });
}

// Find only valid, unused tokens
export async function findPasswordResetToken(tokenHash: string) {
  const now = new Date();

  return db.orm.public.PasswordResetToken
    .where({ tokenHash })
    .where((token) => token.usedAt.isNull())
    .where((token) => token.expiresAt.gt(now))
    .first();
}

// Atomically consume token, update password and revoke sessions
export async function completePasswordReset(data: {
  tokenId: string;
  userId: string;
  passwordHash: string;
}) {
  return db.transaction(async (tx) => {
    const now = new Date();

    // 1. Consume token only if it is still valid
    const consumedToken = await tx.orm.public.PasswordResetToken
      .where({ id: data.tokenId })
      .where({ userId: data.userId })
      .where((token) => token.usedAt.isNull())
      .where((token) => token.expiresAt.gt(now))
      .updateFirst({
        usedAt: now,
      });

    // Token invalid, expired or already used
    if (!consumedToken) {
      return null;
    }

    // 2. Update user password
    const updatedUser = await tx.orm.public.User
      .where({ id: data.userId })
      .updateFirst({
        passwordHash: data.passwordHash,
      });

    // Rollback token consumption if user does not exist
    if (!updatedUser) {
      throw new Error("Password reset user not found.");
    }

    // 3. Revoke all active sessions
    await tx.orm.public.UserSession
      .where({ userId: data.userId })
      .where((session) => session.revokedAt.isNull())
      .updateAll({
        revokedAt: now,
      });

    return {
      success: true,
      userId: updatedUser.id,
    };
  });
}

// ============================================
// SESSION
// ============================================


export async function createSession(data: {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  ipAddress?: string | null;
  userAgent?: string | null;
}) {
  return db.orm.public.UserSession.create({
    userId: data.userId,
    tokenHash: data.tokenHash,
    expiresAt: data.expiresAt,
    ipAddress: data.ipAddress ?? null,
    userAgent: data.userAgent ?? null,
  });
}

export async function findSessionByTokenHash(tokenHash: string) {
  const now = new Date();

  return db.orm.public.UserSession
    .where({ tokenHash })
    .where((session) => session.revokedAt.isNull())
    .where((session) => session.expiresAt.gt(now))
    .first();
}

export async function revokeSession(sessionId: string) {
  return db.orm.public.UserSession
    .where({ id: sessionId })
    .where((session) => session.revokedAt.isNull())
    .updateFirst({
      revokedAt: new Date(),
    });
}

export async function revokeAllUserSessions(userId: string) {
  return db.orm.public.UserSession
    .where({ userId })
    .where((session) => session.revokedAt.isNull())
    .updateAll({
      revokedAt: new Date(),
    });
}

// ============================================
// RATE LIMIT
// ============================================

export interface RateLimitResult {
  allowed: boolean;
  attempts: number;
  blockedUntil: Date | null;
}

export async function checkAndIncrementRateLimit(data: {
  scope: string;
  keyHash: string;
  maxAttempts: number;
  windowMinutes: number;
}) {
  const now = new Date();

  const windowStart = new Date(
    now.getTime() - data.windowMinutes * 60 * 1000
  );

  const blockedUntil = new Date(
    now.getTime() + data.windowMinutes * 60 * 1000
  );

  return db.transaction(async (tx) => {
    const existing = await tx.orm.public.AuthRateLimit
      .where({
        scope: data.scope,
        keyHash: data.keyHash,
      })
      .first();

    // First request for this key
    if (!existing) {
      try {
        const created = await tx.orm.public.AuthRateLimit.create({
          scope: data.scope,
          keyHash: data.keyHash,
          attempts: 1,
          windowStartedAt: now,
          blockedUntil: null,
          updatedAt: now,
        });

        return {
          allowed: true,
          attempts: created.attempts,
          blockedUntil: null,
        };
      } catch {
        // Another concurrent request may have created this row.
        // Do not silently allow the request.
        throw new Error("RATE_LIMIT_INITIALIZATION_RETRY");
      }
    }

    // Already blocked
    if (
      existing.blockedUntil &&
      existing.blockedUntil.getTime() > now.getTime()
    ) {
      return {
        allowed: false,
        attempts: existing.attempts,
        blockedUntil: existing.blockedUntil,
      };
    }

    // Reset expired window
    if (existing.windowStartedAt.getTime() <= windowStart.getTime()) {
      const reset = await tx.orm.public.AuthRateLimit
        .where({ id: existing.id })
        .where((row) => row.windowStartedAt.lte(windowStart))
        .updateFirst({
          attempts: 1,
          windowStartedAt: now,
          blockedUntil: null,
          updatedAt: now,
        });

      if (!reset) {
        throw new Error("RATE_LIMIT_UPDATE_RETRY");
      }

      return {
        allowed: true,
        attempts: 1,
        blockedUntil: null,
      };
    }

    // Limit already reached
    if (existing.attempts >= data.maxAttempts) {
      const block = await tx.orm.public.AuthRateLimit
        .where({ id: existing.id })
        .where((row) => row.attempts.gte(data.maxAttempts))
        .updateFirst({
          blockedUntil: blockedUntil,
          updatedAt: now,
        });

      return {
        allowed: false,
        attempts: existing.attempts,
        blockedUntil: block?.blockedUntil ?? blockedUntil,
      };
    }

    // Atomic increment
    const updated = await tx.orm.public.AuthRateLimit
      .where({ id: existing.id })
      .where((row) => row.attempts.lt(data.maxAttempts))
      .where((row) => row.windowStartedAt.gt(windowStart))
      .updateFirst((row, { fns }) => ({
        attempts: fns.raw`(${row.attempts} + 1)`.returns("pg/int4@1"),
        updatedAt: now,
      }));

    if (!updated) {
      throw new Error("RATE_LIMIT_UPDATE_RETRY");
    }

    // Block after reaching maximum attempts
    if (updated.attempts >= data.maxAttempts) {
      const blocked = await tx.orm.public.AuthRateLimit
        .where({ id: existing.id })
        .where({ attempts: data.maxAttempts })
        .updateFirst({
          blockedUntil,
          updatedAt: now,
        });

      return {
        allowed: false,
        attempts: updated.attempts,
        blockedUntil: blocked?.blockedUntil ?? blockedUntil,
      };
    }

    return {
      allowed: true,
      attempts: updated.attempts,
      blockedUntil: null,
    };
  });
}