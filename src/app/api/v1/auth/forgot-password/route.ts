import { NextRequest } from "next/server";

import { forgotPasswordSchema } from "@/modules/auth/auth.validation";
import { forgotPassword } from "@/modules/auth/auth.service";

import {
  apiSuccess,
  handleApiError,
} from "@/lib/errors/api-handler";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = forgotPasswordSchema.parse(body);

    const result = await forgotPassword(validatedData);

    return apiSuccess(result.message);
  } catch (error) {
    return handleApiError(error);
  }
}