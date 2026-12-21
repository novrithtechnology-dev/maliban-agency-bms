import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import { clearSessionCookie } from "@/lib/auth/cookies";
import { logout } from "@/modules/auth/auth.service";

import {
  apiSuccess,
  handleApiError,
} from "@/lib/errors/api-handler";

export async function POST() {
  try {
    const user = await getCurrentUser();

    if (user) {
      await logout(user.sessionId);
    }

    await clearSessionCookie();

    return apiSuccess("Logged out successfully.");
  } catch (error) {
    return handleApiError(error);
  }
}