
import {
  createLoadingSummary,
  getLoadingSummaryById,
  getLoadingSummaries,
  updateLoadingSummary,
  getLoadingSummaryOptions,
  getLoadingSummarySummary,
  postLoadingSummary,
} from "./loading-summary.repository";

import type {
  CreateLoadingSummaryInput,
  UpdateLoadingSummaryInput,
  LoadingSummaryListQuery,
  LoadingSummaryPeriod,
} from "./loading-summary.types";

export async function createLoadingSummaryService(
  input: CreateLoadingSummaryInput,
  createdById: string,
) {
  return createLoadingSummary(input, createdById);
}

export async function getLoadingSummariesService(
  query: LoadingSummaryListQuery,
) {
  return getLoadingSummaries(query);
}

export async function getLoadingSummaryByIdService(id: string) {
  const summary = await getLoadingSummaryById(id);

  if (!summary) {
    throw new Error("Loading Summary not found.");
  }

  return summary;
}

export async function updateLoadingSummaryService(
  id: string,
  input: UpdateLoadingSummaryInput,
) {
  const existing = await getLoadingSummaryById(id);

  if (!existing) {
    throw new Error("Loading Summary not found.");
  }

  if (existing.status !== "DRAFT") {
    throw new Error(
      "Only draft Loading Summaries can be updated.",
    );
  }

  return updateLoadingSummary(id, input);
}

export async function getLoadingSummaryOptionsService() {
  return getLoadingSummaryOptions();
}

// export async function getLoadingSummarySummaryService() {
//   return getLoadingSummarySummary();
// }

export async function getLoadingSummarySummaryService(
  period: LoadingSummaryPeriod,
) {
  return getLoadingSummarySummary(period);
}

export async function postLoadingSummaryService(
  id: string,
  postedById: string,
) {
  return postLoadingSummary(id, postedById);
}
