import { NextRequest } from "next/server";

import { loginSchema } from "@/modules/auth/auth.validation";
import { login } from "@/modules/auth/auth.service";

import { setSessionCookie } from "@/lib/auth/cookies";

import {
  apiSuccess,
  handleApiError,
} from "@/lib/errors/api-handler";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const validatedData = loginSchema.parse(body);

    const forwardedFor = request.headers.get("x-forwarded-for");

    const ipAddress =
      forwardedFor?.split(",")[0]?.trim() ??
      request.headers.get("x-real-ip");

    const userAgent = request.headers.get("user-agent");

    const result = await login({
      ...validatedData,
      ipAddress,
      userAgent,
    });

    // Set HTTP-only session cookie
    await setSessionCookie(
      result.sessionToken,
      result.session.expiresAt,
    );

    return apiSuccess("Login successful.", {
      user: result.user,
      expiresAt: result.session.expiresAt,
    });
  } catch (error) {
    return handleApiError(error);
  }
}