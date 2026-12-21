import { NextRequest, connection } from "next/server";

import { requireAuth } from "@/lib/auth/session";

import {
  apiSuccess,
  handleApiError,
} from "@/lib/errors/api-handler";

import {
  createProductSchema,
  productListQuerySchema,
} from "@/modules/products/product.validation";

import {
  createProductService,
  getProductsService,
  getProductSummaryService,
} from "@/modules/products/product.service";

// ============================================
// GET PRODUCTS
// ============================================

export async function GET(request: NextRequest) {
  await connection();

  try {
    await requireAuth();

    const searchParams = Object.fromEntries(
      request.nextUrl.searchParams.entries(),
    );

    const query = productListQuerySchema.parse(searchParams);

    const [result, summary] = await Promise.all([
      getProductsService(query),
      getProductSummaryService(),
    ]);

    return apiSuccess(
      "Products retrieved successfully.",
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
// CREATE PRODUCT
// ============================================

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();

    const body = await request.json();

    const validatedData = createProductSchema.parse(body);

    const product = await createProductService(
      validatedData,
      user.id,
    );

    return apiSuccess(
      "Product created successfully.",
      product,
      201,
    );
  } catch (error) {
    return handleApiError(error);
  }
}