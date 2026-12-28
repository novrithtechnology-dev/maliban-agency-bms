import { NextRequest, connection } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import {
  apiSuccess,
  handleApiError,
} from "@/lib/errors/api-handler";

import {
  loadingSummaryPeriodSchema,
} from "@/modules/loading-summary/loading-summary.validation";

import {
  getLoadingSummarySummaryService,
} from "@/modules/loading-summary/loading-summary.service";

export async function GET(request: NextRequest) {
  await connection();

  try {
    await requireAuth();

    const searchParams = Object.fromEntries(
      request.nextUrl.searchParams.entries(),
    );

    const query = loadingSummaryPeriodSchema.parse(searchParams);

    const summary = await getLoadingSummarySummaryService(
      query.period,
    );

    return apiSuccess(
      "Loading Summary statistics retrieved successfully.",
      summary,
    );
  } catch (error) {
    return handleApiError(error);
  }
}