
import {
  createPurchase,
  getPurchaseById,
  getPurchases,
  updatePurchase,
  getPurchaseOptions,
  getPurchaseSummary,
  postPurchase,
} from "./purchase.repository";

import type {
  CreatePurchaseInput,
  UpdatePurchaseInput,
  PurchaseListQuery,
} from "./purchase.types";

export async function createPurchaseService(
  input: CreatePurchaseInput,
  createdById: string,
) {
  return createPurchase(input, createdById);
}

export async function getPurchasesService(
  query: PurchaseListQuery,
) {
  return getPurchases(query);
}

export async function getPurchaseByIdService(
  id: string,
) {
  const purchase = await getPurchaseById(id);

  if (!purchase) {
    throw new Error("Purchase not found.");
  }

  return purchase;
}

export async function updatePurchaseService(
  id: string,
  input: UpdatePurchaseInput,
) {
  const existingPurchase = await getPurchaseById(id);

  if (!existingPurchase) {
    throw new Error("Purchase not found.");
  }

  if (existingPurchase.status !== "DRAFT") {
    throw new Error("Only draft purchases can be updated.");
  }

  return updatePurchase(id, input);
}

export async function getPurchaseOptionsService() {
  return getPurchaseOptions();
}

// export async function getPurchaseSummaryService() {
//   return getPurchaseSummary();
// }

export async function getPurchaseSummaryService(
  period: PurchaseListQuery["period"] = "thisMonth",
) {
  return getPurchaseSummary(period);
}

export async function postPurchaseService(
  id: string,
  createdById: string,
) {
  return postPurchase(id, createdById);
}