import { NextRequest } from "next/server";

import { resetPasswordSchema } from "@/modules/auth/auth.validation";
import { resetPassword } from "@/modules/auth/auth.service";

import {
  apiSuccess,
  handleApiError,
} from "@/lib/errors/api-handler";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = resetPasswordSchema.parse(body);

    const result = await resetPassword(validatedData);

    return apiSuccess(result.message);
  } catch (error) {
    return handleApiError(error);
  }
}