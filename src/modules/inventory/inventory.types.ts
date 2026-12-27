export type InventoryStatus =
  | "IN_STOCK"
  | "LOW_STOCK"
  | "OUT_OF_STOCK";

export interface InventoryListQuery {
  search?: string;
  categoryId?: string;
  page: number;
  limit: number;
}

export interface InventoryItem {
  productId: string;
  productName: string;
  sku: string;
  categoryId: string;
  categoryName: string;
  unitId: string;
  unitName: string;
  quantity: string;
  minimumStock: string;
  averageCost: string;
  stockValue: string;
  status: InventoryStatus;
}

export interface InventorySummary {
  stockItems: number;
  stockValue: string;
  lowStock: number;
  outOfStock: number;
}

export interface InventoryListResponse {
  items: InventoryItem[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

export interface InventoryTransactionQuery {
  page: number;
  limit: number;
}

export interface InventoryTransactionItem {
  id: string;
  transactionType: string;
  referenceType: string | null;
  referenceId: string | null;
  quantityIn: string;
  quantityOut: string;
  unitCost: string | null;
  totalCost: string | null;
  balanceAfter: string;
  notes: string | null;
  createdAt: Date;
  createdById: string | null;
}

export interface InventoryTransactionResponse {
  items: InventoryTransactionItem[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}