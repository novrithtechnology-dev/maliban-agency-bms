
import { NextRequest, connection } from "next/server";

import { requireAuth } from "@/lib/auth/session";

import {
  apiSuccess,
  handleApiError,
} from "@/lib/errors/api-handler";

import {
  createPurchaseSchema,
  purchaseListQuerySchema,
} from "@/modules/purchases/purchase.validation";

import {
  createPurchaseService,
  getPurchasesService,
  getPurchaseSummaryService,
} from "@/modules/purchases/purchase.service";

// ============================================
// GET PURCHASES
// ============================================

export async function GET(request: NextRequest) {
  await connection();

  try {
    await requireAuth();

    const searchParams = Object.fromEntries(
      request.nextUrl.searchParams.entries(),
    );

    const query = purchaseListQuerySchema.parse(searchParams);

    const [result, summary] = await Promise.all([
      getPurchasesService(query),
      getPurchaseSummaryService(),
    ]);

    return apiSuccess(
      "Purchases retrieved successfully.",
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
// CREATE PURCHASE
// ============================================

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();

    const body = await request.json();

    const validatedData = createPurchaseSchema.parse(body);

    const purchase = await createPurchaseService(
      validatedData,
      user.id,
    );

    return apiSuccess(
      "Purchase created successfully.",
      purchase,
      201,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
