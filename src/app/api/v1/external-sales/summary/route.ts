import { NextRequest, connection } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import {
  apiSuccess,
  handleApiError,
} from "@/lib/errors/api-handler";

import {
  externalSalePeriodSchema,
} from "@/modules/external-sales/external-sales.validation";

import {
  getExternalSaleSummaryService,
} from "@/modules/external-sales/external-sales.service";

export async function GET(request: NextRequest) {
  await connection();

  try {
    await requireAuth();

    const searchParams = Object.fromEntries(
      request.nextUrl.searchParams.entries(),
    );

    const query = externalSalePeriodSchema.parse(searchParams);

    const summary = await getExternalSaleSummaryService(
      query.period,
    );

    return apiSuccess(
      "External Sales statistics retrieved successfully.",
      summary,
    );
  } catch (error) {
    return handleApiError(error);
  }
}