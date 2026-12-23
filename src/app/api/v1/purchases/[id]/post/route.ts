import { connection } from "next/server";


import { purchaseIdSchema } from "@/modules/purchases/purchase.validation";
import { postPurchaseService } from "@/modules/purchases/purchase.service";
import { requireAuth } from "@/lib/auth/session";
import { apiSuccess, handleApiError } from "@/lib/errors/api-handler";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await connection();

    const auth = await requireAuth();

    const { id } = await context.params;

    const validatedId = purchaseIdSchema.parse({ id });

    const result = await postPurchaseService(
      validatedId.id,
      auth.id,
    );

    return apiSuccess(
      "Purchase posted successfully.",
      result,
    );
  } catch (error) {
    return handleApiError(error);
  }
}