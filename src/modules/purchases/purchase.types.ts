
import type {
  CreatePurchaseSchema,
  UpdatePurchaseSchema,
} from "./purchase.validation";

export type CreatePurchaseInput = CreatePurchaseSchema;

export type UpdatePurchaseInput = UpdatePurchaseSchema;

export interface PurchaseListQuery {
  search?: string;
  supplierId?: string;
  categoryId?: string;
  status?: "DRAFT" | "POSTED" | "CANCELLED" | "all";
  period?:
    | "today"
    | "thisWeek"
    | "thisMonth"
    | "threeMonths"
    | "thisYear"
    | "allTime";
  fromDate?: Date;
  toDate?: Date;
  page: number;
  limit: number;
}

export interface PurchaseListItem {
  id: string;
  purchaseNumber: string;
  supplierName: string;
  supplierInvoiceNo: string | null;
  purchaseDate: string;
  itemCount: number;
  totalCases: string;
  totalUnits: string;
  subtotal: string;
  discount: string;
  totalAmount: string;
  paidAmount: string;
  balanceAmount: string;
  status: string;
}

// export interface PurchaseSummary {
//   totalPurchases: number;
//   totalSuppliers: number;
//   totalCases: string;
//   totalUnits: string;
//   totalPurchaseValue: string;
//   draftPurchases: number;
//   postedPurchases: number;
// }

export interface PurchaseSummary {
  totalPurchases: number;
  totalCases: string;
  totalUnits: string;
  totalPurchaseValue: string;
  draftPurchases: number;
  postedPurchases: number;
}

export interface PurchaseOptions {
  suppliers: {
    id: string;
    supplierName: string;
    supplierCode: string | null;
  }[];

  products: {
    id: string;
    productName: string;
    sku: string;
    baseUnit: string;
    caseName: string | null;
    unitsPerCase: string;
    sellingPrice: string;
  }[];
}
