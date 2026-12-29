
import { NextRequest } from "next/server";

import { requireAuth } from "@/lib/auth/session";

import {
  apiSuccess,
  handleApiError,
} from "@/lib/errors/api-handler";

import {
  externalSaleIdSchema,
  updateExternalSaleSchema,
} from "@/modules/external-sales/external-sales.validation";

import {
  getExternalSaleByIdService,
  updateExternalSaleService,
  deleteExternalSaleService,
} from "@/modules/external-sales/external-sales.service";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

// ============================================
// GET EXTERNAL SALE
// ============================================

export async function GET(
  _request: NextRequest,
  context: RouteContext,
) {
  try {
    await requireAuth();

    const { id } = await context.params;

    externalSaleIdSchema.parse({ id });

    const summary = await getExternalSaleByIdService(id);

    return apiSuccess(
      "External Sale retrieved successfully.",
      summary,
    );
  } catch (error) {
    return handleApiError(error);
  }
}

// ============================================
// UPDATE EXTERNAL SALE
// ============================================

export async function PATCH(
  request: NextRequest,
  context: RouteContext,
) {
  try {
    await requireAuth();

    const { id } = await context.params;

    externalSaleIdSchema.parse({ id });

    const body = await request.json();

    const validatedData = updateExternalSaleSchema.parse(body);

    const summary = await updateExternalSaleService(
      id,
      validatedData,
    );

    return apiSuccess(
      "External Sale updated successfully.",
      summary,
    );
  } catch (error) {
    return handleApiError(error);
  }
}

// ============================================
// DELETE EXTERNAL SALE
// ============================================

export async function DELETE(
  _request: NextRequest,
  context: RouteContext,
) {
  try {
    await requireAuth();

    const { id } = await context.params;

    externalSaleIdSchema.parse({ id });

    const result = await deleteExternalSaleService(id);

    return apiSuccess(
      "External Sale deleted successfully.",
      result,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
