
import { connection } from "next/server";

import { requireAuth } from "@/lib/auth/session";

import {
  apiSuccess,
  handleApiError,
} from "@/lib/errors/api-handler";

import {
  getLoadingSummaryOptionsService,
} from "@/modules/loading-summary/loading-summary.service";

export async function GET() {
  await connection();

  try {
    await requireAuth();

    const options = await getLoadingSummaryOptionsService();

    return apiSuccess(
      "Loading Summary options retrieved successfully.",
      options,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
