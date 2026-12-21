import { connection } from "next/server";

import { requireAuth } from "@/lib/auth/session";

import {
  apiSuccess,
  handleApiError,
} from "@/lib/errors/api-handler";

import {
  getProductOptionsService,
} from "@/modules/products/product.service";

export async function GET() {
  // Wait for an actual incoming request.
  // Keep this outside try/catch so Next.js can handle
  // its prerender control flow correctly.
  await connection();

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