
import { NextRequest } from "next/server";

import { requireAuth } from "@/lib/auth/session";

import {
  apiSuccess,
  handleApiError,
} from "@/lib/errors/api-handler";

import {
  purchaseIdSchema,
  updatePurchaseSchema,
} from "@/modules/purchases/purchase.validation";

import {
  getPurchaseByIdService,
  updatePurchaseService,
} from "@/modules/purchases/purchase.service";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

// ============================================
// GET PURCHASE
// ============================================

export async function GET(
  _request: NextRequest,
  context: RouteContext,
) {
  try {
    await requireAuth();

    const { id } = await context.params;

    purchaseIdSchema.parse({ id });

    const purchase = await getPurchaseByIdService(id);

    return apiSuccess(
      "Purchase retrieved successfully.",
      purchase,
    );
  } catch (error) {
    return handleApiError(error);
  }
}

// ============================================
// UPDATE PURCHASE
// ============================================

export async function PATCH(
  request: NextRequest,
  context: RouteContext,
) {
  try {
    await requireAuth();

    const { id } = await context.params;

    purchaseIdSchema.parse({ id });

    const body = await request.json();

    const validatedData = updatePurchaseSchema.parse(body);

    const purchase = await updatePurchaseService(
      id,
      validatedData,
    );

    return apiSuccess(
      "Purchase updated successfully.",
      purchase,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
