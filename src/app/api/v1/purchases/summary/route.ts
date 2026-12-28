import { NextRequest, connection } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { apiSuccess, handleApiError } from "@/lib/errors/api-handler";
import { purchaseListQuerySchema } from "@/modules/purchases/purchase.validation";
import { getPurchaseSummaryService } from "@/modules/purchases/purchase.service";

export async function GET(request: NextRequest) {
  await connection();

  try {
    await requireAuth();

    const searchParams = Object.fromEntries(
      request.nextUrl.searchParams.entries(),
    );

    const query = purchaseListQuerySchema.parse(searchParams);

    const summary = await getPurchaseSummaryService(query.period);

    return apiSuccess(
      "Purchase summary retrieved successfully.",
      summary,
    );
  } catch (error) {
    return handleApiError(error);
  }
}