import { NextRequest } from "next/server";

import { verifyOtpSchema } from "@/modules/auth/auth.validation";
import { verifyOtp } from "@/modules/auth/auth.service";
import { setSessionCookie } from "@/lib/auth/cookies";

import {
  apiSuccess,
  handleApiError,
} from "@/lib/errors/api-handler";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = verifyOtpSchema.parse(body);

    const result = await verifyOtp(validatedData);

    await setSessionCookie(
      result.sessionToken,
      result.session.expiresAt,
    );

    return apiSuccess("Verification successful.", {
      user: result.user,
      expiresAt: result.session.expiresAt,
    });
  } catch (error) {
    return handleApiError(error);
  }
}