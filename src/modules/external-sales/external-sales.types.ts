
import type {
  CreateExternalSaleSchema,
  UpdateExternalSaleSchema,
} from "./external-sales.validation";

export type CreateExternalSaleInput = CreateExternalSaleSchema;

export type UpdateExternalSaleInput = UpdateExternalSaleSchema;

export interface ExternalSaleListQuery {
  search?: string;
  fromDate?: Date;
  toDate?: Date;
  page: number;
  limit: number;
}

export interface ExternalSaleListItem {
  id: string;
  summaryNumber: string;
  summaryDate: string;
  areaName: string | null;
  routeName: string | null;
  dealerCount: number;
  grossSale: string;
  discount: string;
  marketReturn: string;
  netSale: string;
  creditGiven: string;
  cashCollection: string;
  chequeAmount: string;
}

export interface ExternalSaleSummary {
  totalSummaries: number;
  totalGrossSale: string;
  totalDiscount: string;
  totalMarketReturn: string;
  totalNetSale: string;
  totalCreditGiven: string;
  totalCashCollection: string;
  totalChequeAmount: string;
}
