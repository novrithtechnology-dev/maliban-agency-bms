import {
  getInventory,
  getInventorySummary,
  getInventoryTransactions,
} from "./inventory.repository";

import type {
  InventoryListQuery,
  InventoryTransactionQuery,
} from "./inventory.types";

export async function getInventoryService(
  query: InventoryListQuery,
) {
  return getInventory(query);
}

export async function getInventorySummaryService() {
  return getInventorySummary();
}

export async function getInventoryTransactionsService(
  productId: string,
  query: InventoryTransactionQuery,
) {
  return getInventoryTransactions(productId, query);
}