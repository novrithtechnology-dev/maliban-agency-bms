
import { NextRequest } from "next/server";

import { requireAuth } from "@/lib/auth/session";

import {
  apiSuccess,
  handleApiError,
} from "@/lib/errors/api-handler";

import {
  loadingSummaryIdSchema,
  updateLoadingSummarySchema,
} from "@/modules/loading-summary/loading-summary.validation";

import {
  getLoadingSummaryByIdService,
  updateLoadingSummaryService,
} from "@/modules/loading-summary/loading-summary.service";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

// ============================================
// GET LOADING SUMMARY
// ============================================

export async function GET(
  _request: NextRequest,
  context: RouteContext,
) {
  try {
    await requireAuth();

    const { id } = await context.params;

    loadingSummaryIdSchema.parse({ id });

    const summary = await getLoadingSummaryByIdService(id);

    return apiSuccess(
      "Loading Summary retrieved successfully.",
      summary,
    );
  } catch (error) {
    return handleApiError(error);
  }
}

// ============================================
// UPDATE LOADING SUMMARY
// ============================================

export async function PATCH(
  request: NextRequest,
  context: RouteContext,
) {
  try {
    await requireAuth();

    const { id } = await context.params;

    loadingSummaryIdSchema.parse({ id });

    const body = await request.json();

    const validatedData = updateLoadingSummarySchema.parse(body);

    const summary = await updateLoadingSummaryService(
      id,
      validatedData,
    );

    return apiSuccess(
      "Loading Summary updated successfully.",
      summary,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
