import { NextRequest } from "next/server";

import { resendOtpSchema } from "@/modules/auth/auth.validation";
import { resendOtp } from "@/modules/auth/auth.service";

import {
  apiSuccess,
  handleApiError,
} from "@/lib/errors/api-handler";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = resendOtpSchema.parse(body);

    const result = await resendOtp(validatedData);

    return apiSuccess(result.message);
  } catch (error) {
    return handleApiError(error);
  }
}