import { NextRequest, connection } from "next/server";

import { requireAuth } from "@/lib/auth/session";

import {
  apiSuccess,
  handleApiError,
} from "@/lib/errors/api-handler";

import {
  inventoryListQuerySchema,
} from "@/modules/inventory/inventory.validation";

import {
  getInventoryService,
} from "@/modules/inventory/inventory.service";

// ============================================
// GET INVENTORY
// ============================================

export async function GET(request: NextRequest) {
  await connection();

  try {
    await requireAuth();

    const searchParams = Object.fromEntries(
      request.nextUrl.searchParams.entries(),
    );

    const query = inventoryListQuerySchema.parse(
      searchParams,
    );

    const result = await getInventoryService(query);

    return apiSuccess(
      "Inventory retrieved successfully.",
      result,
    );
  } catch (error) {
    return handleApiError(error);
  }
}