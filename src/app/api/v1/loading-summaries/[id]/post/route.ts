
import { connection } from "next/server";

import { loadingSummaryIdSchema } from "@/modules/loading-summary/loading-summary.validation";
import { postLoadingSummaryService } from "@/modules/loading-summary/loading-summary.service";
import { requireAuth } from "@/lib/auth/session";
import {
  apiSuccess,
  handleApiError,
} from "@/lib/errors/api-handler";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await connection();

    const auth = await requireAuth();

    const { id } = await context.params;

    const validatedId = loadingSummaryIdSchema.parse({ id });

    const result = await postLoadingSummaryService(
      validatedId.id,
      auth.id,
    );

    return apiSuccess(
      "Loading Summary posted successfully.",
      result,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
