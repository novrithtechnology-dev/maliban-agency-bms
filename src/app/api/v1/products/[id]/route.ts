import { NextRequest } from "next/server";

import { requireAuth } from "@/lib/auth/session";

import {
  apiSuccess,
  handleApiError,
} from "@/lib/errors/api-handler";

import {
  productIdSchema,
  updateProductSchema,
} from "@/modules/products/product.validation";

import {
  getProductByIdService,
  updateProductService,
  deleteProductService,
} from "@/modules/products/product.service";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

// ============================================
// GET PRODUCT
// ============================================

export async function GET(
  _request: NextRequest,
  context: RouteContext,
) {
  try {
    await requireAuth();

    const { id } = await context.params;

    productIdSchema.parse({ id });

    const product = await getProductByIdService(id);

    return apiSuccess(
      "Product retrieved successfully.",
      product,
    );
  } catch (error) {
    return handleApiError(error);
  }
}

// ============================================
// UPDATE PRODUCT
// ============================================

export async function PATCH(
  request: NextRequest,
  context: RouteContext,
) {
  try {
    await requireAuth();

    const { id } = await context.params;

    productIdSchema.parse({ id });

    const body = await request.json();

    const validatedData = updateProductSchema.parse(body);

    const product = await updateProductService(
      id,
      validatedData,
    );

    return apiSuccess(
      "Product updated successfully.",
      product,
    );
  } catch (error) {
    return handleApiError(error);
  }
}

// ============================================
// DELETE PRODUCT (SOFT DELETE)
// ============================================

export async function DELETE(
  _request: NextRequest,
  context: RouteContext,
) {
  try {
    await requireAuth();

    const { id } = await context.params;

    productIdSchema.parse({ id });

    const result = await deleteProductService(id);

    return apiSuccess(
      "Product deactivated successfully.",
      result,
    );
  } catch (error) {
    return handleApiError(error);
  }
}