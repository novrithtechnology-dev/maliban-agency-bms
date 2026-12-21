export interface CreateProductInput {
  productName: string;
  sku: string;
  categoryId?: string | null;
  baseUnitId: string;
  caseId?: string | null;
  unitsPerCase?: number;
  minimumStock?: number;
  sellingPrice?: number;
}

export interface UpdateProductInput {
  productName?: string;
  sku?: string;
  categoryId?: string | null;
  baseUnitId?: string;
  caseId?: string | null;
  unitsPerCase?: number;
  minimumStock?: number;
  sellingPrice?: number;
  isActive?: boolean;
}

export interface ProductListQuery {
  search?: string;
  categoryId?: string;
  status?: "active" | "inactive" | "all";
  page: number;
  limit: number;
}

export interface ProductListItem {
  id: string;
  productName: string;
  sku: string;
  category: string | null;
  baseUnit: string;
  caseName: string | null;
  unitsPerCase: string;
  minimumStock: string;
  sellingPrice: string;
  isActive: boolean;
}

export interface ProductOptions {
  categories: {
    id: string;
    categoryName: string;
  }[];

  units: {
    id: string;
    unitName: string;
    unitCode: string;
  }[];

  cases: {
    id: string;
    caseName: string;
    caseCode: string | null;
  }[];
}