import { requireAuth } from "@/lib/auth/session";

import {
  apiSuccess,
  handleApiError,
} from "@/lib/errors/api-handler";

import { getProductOptionsService } from "@/modules/products/product.service";

export async function GET() {
  try {
    await requireAuth();

    const options = await getProductOptionsService();

    return apiSuccess(
      "Product options retrieved successfully.",
      options,
    );
  } catch (error) {
    return handleApiError(error);
  }
}