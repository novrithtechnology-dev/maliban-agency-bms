import { CreateLoadingSummarySchema, UpdateLoadingSummarySchema } from "./loading-summary.validation";



export type CreateLoadingSummaryInput = CreateLoadingSummarySchema;
export type UpdateLoadingSummaryInput = UpdateLoadingSummarySchema;

export type LoadingSummaryPeriod =
  | "today"
  | "thisWeek"
  | "thisMonth"
  | "last3Months"
  | "thisYear"
  | "allTime";
  
export interface LoadingSummaryListQuery {
  search?: string;
  salesRepId?: string;
  status?: "DRAFT" | "POSTED" | "CANCELLED" | "all";
  fromDate?: Date;
  toDate?: Date;
  page: number;
  limit: number;
}

export interface LoadingSummaryListItem {
  id: string;
  summaryNumber: string;
  salesRepName: string;
  invoiceNumbers: string | null;
  invoiceDate: string;
  itemCount: number;
  totalSalesAmount: string;
  totalReturnAmount: string;
  netSalesAmount: string;
  status: string;
}

export interface LoadingSummaryOptions {
  salesReps: {
    id: string;
    repName: string;
  }[];
  products: {
    id: string;
    productName: string;
    sku: string;
    baseUnit: string;
    caseName: string | null;
    unitsPerCase: string;
    sellingPrice: string;
    availableStock: string;
  }[];
}

export interface LoadingSummarySummary {
  totalSummaries: number;
  draftSummaries: number;
  postedSummaries: number;
  totalSalesAmount: string;
  totalReturnAmount: string;
  netSalesAmount: string;
}
