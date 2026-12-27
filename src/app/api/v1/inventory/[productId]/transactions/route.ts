import { NextRequest, connection } from "next/server";

import { requireAuth } from "@/lib/auth/session";

import {
  apiSuccess,
  handleApiError,
} from "@/lib/errors/api-handler";

import {
  inventoryTransactionQuerySchema,
} from "@/modules/inventory/inventory.validation";

import {
  getInventoryTransactionsService,
} from "@/modules/inventory/inventory.service";

// ============================================
// GET PRODUCT STOCK TRANSACTIONS
// ============================================

interface RouteContext {
  params: Promise<{
    productId: string;
  }>;
}

export async function GET(
  request: NextRequest,
  { params }: RouteContext,
) {
  await connection();

  try {
    await requireAuth();

    const { productId } = await params;

    const searchParams = Object.fromEntries(
      request.nextUrl.searchParams.entries(),
    );

    const query = inventoryTransactionQuerySchema.parse(
      searchParams,
    );

    const result =
      await getInventoryTransactionsService(
        productId,
        query,
      );

    return apiSuccess(
      "Stock transactions retrieved successfully.",
      result,
    );
  } catch (error) {
    return handleApiError(error);
  }
}