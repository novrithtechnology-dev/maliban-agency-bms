import { connection } from "next/server";

import { requireAuth } from "@/lib/auth/session";

import {
  apiSuccess,
  handleApiError,
} from "@/lib/errors/api-handler";

import {
  getInventorySummaryService,
} from "@/modules/inventory/inventory.service";

// ============================================
// GET INVENTORY SUMMARY
// ============================================

export async function GET() {
  await connection();

  try {
    await requireAuth();

    const summary = await getInventorySummaryService();

    return apiSuccess(
      "Inventory summary retrieved successfully.",
      summary,
    );
  } catch (error) {
    return handleApiError(error);
  }
}