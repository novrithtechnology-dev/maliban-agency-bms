
import { connection } from "next/server";

import { requireAuth } from "@/lib/auth/session";

import {
  apiSuccess,
  handleApiError,
} from "@/lib/errors/api-handler";

import {
  getPurchaseOptionsService,
} from "@/modules/purchases/purchase.service";

export async function GET() {
  await connection();

  try {
    await requireAuth();

    const options = await getPurchaseOptionsService();

    return apiSuccess(
      "Purchase options retrieved successfully.",
      options,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
