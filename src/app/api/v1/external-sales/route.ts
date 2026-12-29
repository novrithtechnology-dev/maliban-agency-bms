
import { NextRequest, connection } from "next/server";

import { requireAuth } from "@/lib/auth/session";

import {
  apiSuccess,
  handleApiError,
} from "@/lib/errors/api-handler";

import {
  createExternalSaleSchema,
  externalSaleListQuerySchema,
} from "@/modules/external-sales/external-sales.validation";

import {
  createExternalSaleService,
  getExternalSalesService,
} from "@/modules/external-sales/external-sales.service";

// ============================================
// GET EXTERNAL SALES
// ============================================

export async function GET(request: NextRequest) {
  await connection();

  try {
    await requireAuth();

    const searchParams = Object.fromEntries(
      request.nextUrl.searchParams.entries(),
    );

    const query = externalSaleListQuerySchema.parse(searchParams);

    const result = await getExternalSalesService(query);

    return apiSuccess(
      "External Sales retrieved successfully.",
      result,
    );
  } catch (error) {
    return handleApiError(error);
  }
}

// ============================================
// CREATE EXTERNAL SALE
// ============================================

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();

    const body = await request.json();

    const validatedData = createExternalSaleSchema.parse(body);

    const summary = await createExternalSaleService(
      validatedData,
      user.id,
    );

    return apiSuccess(
      "External Sale created successfully.",
      summary,
      201,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
