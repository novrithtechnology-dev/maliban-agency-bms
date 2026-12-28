
import { NextRequest, connection } from "next/server";

import { requireAuth } from "@/lib/auth/session";

import {
  apiSuccess,
  handleApiError,
} from "@/lib/errors/api-handler";

import {
  createLoadingSummarySchema,
  loadingSummaryListQuerySchema,
} from "@/modules/loading-summary/loading-summary.validation";

import {
  createLoadingSummaryService,
  getLoadingSummariesService,
  getLoadingSummarySummaryService,
} from "@/modules/loading-summary/loading-summary.service";

// ============================================
// GET LOADING SUMMARIES
// ============================================

export async function GET(request: NextRequest) {
  await connection();

  try {
    await requireAuth();

    const searchParams = Object.fromEntries(
      request.nextUrl.searchParams.entries(),
    );

    const query = loadingSummaryListQuerySchema.parse(searchParams);

    const [result, summary] = await Promise.all([
      getLoadingSummariesService(query),
      getLoadingSummarySummaryService("allTime"),
    ]);

    return apiSuccess(
      "Loading Summaries retrieved successfully.",
      {
        ...result,
        summary,
      },
    );
  } catch (error) {
    return handleApiError(error);
  }
}

// ============================================
// CREATE LOADING SUMMARY
// ============================================

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();

    const body = await request.json();

    const validatedData = createLoadingSummarySchema.parse(body);

    const summary = await createLoadingSummaryService(
      validatedData,
      user.id,
    );

    return apiSuccess(
      "Loading Summary created successfully.",
      summary,
      201,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
