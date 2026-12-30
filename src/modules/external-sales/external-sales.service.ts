
import {
  createExternalSale,
  getExternalSaleById,
  getExternalSales,
  updateExternalSale,
  deleteExternalSale,
  getExternalSaleSummary,
} from "./external-sales.repository";

import type {
  CreateExternalSaleInput,
  UpdateExternalSaleInput,
  ExternalSaleListQuery,
} from "./external-sales.types";

export async function createExternalSaleService(
  input: CreateExternalSaleInput,
  createdById: string,
) {
  return createExternalSale(input, createdById);
}

export async function getExternalSalesService(
  query: ExternalSaleListQuery,
) {
  return getExternalSales(query);
}

export async function getExternalSaleByIdService(id: string) {
  const summary = await getExternalSaleById(id);

  if (!summary) {
    throw new Error("External Sale not found.");
  }

  return summary;
}

export async function updateExternalSaleService(
  id: string,
  input: UpdateExternalSaleInput,
) {
  const existing = await getExternalSaleById(id);

  if (!existing) {
    throw new Error("External Sale not found.");
  }

  return updateExternalSale(id, input);
}

export async function deleteExternalSaleService(id: string) {
  const existing = await getExternalSaleById(id);

  if (!existing) {
    throw new Error("External Sale not found.");
  }

  return deleteExternalSale(id);
}

export async function getExternalSaleSummaryService(
  period: string,
) {
  return getExternalSaleSummary(period);
}
