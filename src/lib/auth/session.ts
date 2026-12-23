import { getSessionCookie } from "./cookies";
import { hashToken } from "@/modules/auth/auth.utils";
import {
  findSessionByTokenHash,
  findUserWithRoleById,
} from "@/modules/auth/auth.repository";
import { redirect } from "next/navigation";
import { hasAccess } from "./access-control";

import { AppError } from "@/lib/errors/app-error";
import { connection } from "next/server";

export async function getCurrentUser() {
  const token = await getSessionCookie();

  if (!token) {
    return null;
  }

  const tokenHash = hashToken(token);

  const session = await findSessionByTokenHash(tokenHash);

  if (!session) {
    return null;
  }

  if (session.expiresAt <= new Date() || session.revokedAt) {
    return null;
  }

  const user = await findUserWithRoleById(session.userId);

  if (!user || !user.isActive) {
    return null;
  }

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    sessionId: session.id,
  };
}

export async function requireAuth() {
  const user = await getCurrentUser();

  if (!user) {
    throw new AppError(
      "Authentication required.",
      401,
      "UNAUTHORIZED",
    );
  }

  return user;
}

export async function requireRole(
  allowedRoles: string[],
) {
  const user = await requireAuth();

  if (!allowedRoles.includes(user.role)) {
    throw new AppError(
      "You do not have permission to perform this action.",
      403,
      "FORBIDDEN",
    );
  }

  return user;
}

export async function requireModuleAccess(module: string) {
  await connection();

  const user = await requireAuth();

  if (!hasAccess(user.role, module)) {
    redirect("/unauthorized");
  }

  return user;
}