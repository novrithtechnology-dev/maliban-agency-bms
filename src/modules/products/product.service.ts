import { AppError } from "@/lib/errors/app-error";

import {
  createProduct,
  findProductById,
  findProductBySku,
  findProductBySkuExceptId,
  findAllProducts,
  findActiveCategories,
  findActiveUnits,
  findActiveCases,
  findCategoryById,
  findUnitById,
  findCaseById,
  softDeleteProduct,
  updateProduct,
  countProducts,
  countCategories,
  findAllInventories,
} from "@/modules/products/product.repository";
import type {
  CreateProductInput,
  UpdateProductInput,
  ProductListQuery,
} from "@/modules/products/product.types";

// ============================================
// CREATE PRODUCT
// ============================================

export async function createProductService(
  input: CreateProductInput,
  userId: string,
) {
  const existingProduct = await findProductBySku(input.sku);

  if (existingProduct) {
    throw new AppError(
      "A product with this SKU already exists.",
      409,
      "DUPLICATE_SKU",
    );
  }

  await validateProductReferences(input);

  return createProduct(input, userId);
}

// ============================================
// GET PRODUCT LIST
// ============================================

export async function getProductsService(
  query: ProductListQuery,
) {
  let products = await findAllProducts();

  // Status filter
  if (query.status === "active") {
    products = products.filter(
      (product) => product.isActive,
    );
  } else if (query.status === "inactive") {
    products = products.filter(
      (product) => !product.isActive,
    );
  }

  // Category filter
  if (query.categoryId) {
    products = products.filter(
      (product) => product.categoryId === query.categoryId,
    );
  }

  // Search filter
  if (query.search) {
    const search = query.search.toLowerCase();

    products = products.filter(
      (product) =>
        product.productName.toLowerCase().includes(search) ||
        product.sku.toLowerCase().includes(search),
    );
  }

  const total = products.length;

  const startIndex = (query.page - 1) * query.limit;

  const paginatedProducts = products.slice(
    startIndex,
    startIndex + query.limit,
  );

  const [
    categories,
    units,
    cases,
  ] = await Promise.all([
    findActiveCategories(),
    findActiveUnits(),
    findActiveCases(),
  ]);

  // Lookup maps
  const categoryMap = new Map(
    categories.map((item) => [
      item.id,
      item.categoryName,
    ]),
  );

  const unitMap = new Map(
    units.map((item) => [
      item.id,
      item.unitName,
    ]),
  );

  const caseMap = new Map(
    cases.map((item) => [
      item.id,
      item.caseName,
    ]),
  );

  const data = paginatedProducts.map((product) => ({
    id: product.id,
    productName: product.productName,
    sku: product.sku,

    category: product.categoryId
      ? categoryMap.get(product.categoryId) ?? null
      : null,

    baseUnit:
      unitMap.get(product.baseUnitId) ?? "Unknown",

    caseName: product.caseId
      ? caseMap.get(product.caseId) ?? null
      : null,

    unitsPerCase: product.unitsPerCase?.toString() ?? "0",

    minimumStock: product.minimumStock?.toString() ?? "0",

    sellingPrice: product.sellingPrice?.toString() ?? "0",

    isActive: product.isActive,
  }));

  return {
    products: data,

    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

// ============================================
// GET PRODUCT BY ID
// ============================================

export async function getProductByIdService(id: string) {
  const product = await findProductById(id);

  if (!product) {
    throw new AppError(
      "Product not found.",
      404,
      "PRODUCT_NOT_FOUND",
    );
  }

  return {
    ...product,

    unitsPerCase: product.unitsPerCase?.toString() ?? "0",

    minimumStock: product.minimumStock?.toString() ?? "0",

    sellingPrice: product.sellingPrice?.toString() ?? "0",
  };
}

// ============================================
// UPDATE PRODUCT
// ============================================

export async function updateProductService(
  id: string,
  input: UpdateProductInput,
) {
  const existingProduct = await findProductById(id);

  if (!existingProduct) {
    throw new AppError(
      "Product not found.",
      404,
      "PRODUCT_NOT_FOUND",
    );
  }

  if (!existingProduct.isActive) {
    throw new AppError(
      "Inactive products cannot be edited.",
      409,
      "PRODUCT_INACTIVE",
    );
  }

  if (
    input.sku !== undefined &&
    input.sku !== existingProduct.sku
  ) {
    const duplicate = await findProductBySkuExceptId(
      input.sku,
      id,
    );

    if (duplicate) {
      throw new AppError(
        "A product with this SKU already exists.",
        409,
        "DUPLICATE_SKU",
      );
    }
  }

  await validateProductReferences({
    categoryId: input.categoryId,
    baseUnitId: input.baseUnitId,
    caseId: input.caseId,
  });

  const updatedProduct = await updateProduct(id, input);

  if (!updatedProduct) {
    throw new AppError(
      "Unable to update product.",
      409,
      "PRODUCT_UPDATE_FAILED",
    );
  }

  return updatedProduct;
}

// ============================================
// SOFT DELETE PRODUCT
// ============================================

export async function deleteProductService(id: string) {
  const product = await findProductById(id);

  if (!product) {
    throw new AppError(
      "Product not found.",
      404,
      "PRODUCT_NOT_FOUND",
    );
  }

  if (!product.isActive) {
    throw new AppError(
      "Product is already inactive.",
      409,
      "PRODUCT_ALREADY_INACTIVE",
    );
  }

  const deletedProduct = await softDeleteProduct(id);

  if (!deletedProduct) {
    throw new AppError(
      "Unable to deactivate product.",
      409,
      "PRODUCT_DELETE_FAILED",
    );
  }

  return {
    id,
    isActive: false,
  };
}

// ============================================
// PRODUCT OPTIONS
// ============================================

export async function getProductOptionsService() {
  const [
    categories,
    units,
    cases,
  ] = await Promise.all([
    findActiveCategories(),
    findActiveUnits(),
    findActiveCases(),
  ]);

  return {
    categories: categories.map((item) => ({
      id: item.id,
      categoryName: item.categoryName,
    })),

    units: units.map((item) => ({
      id: item.id,
      unitName: item.unitName,
      unitCode: item.unitCode,
    })),

    cases: cases.map((item) => ({
      id: item.id,
      caseName: item.caseName,
      caseCode: item.caseCode,
    })),
  };
}

// ============================================
// PRODUCT SUMMARY
// ============================================

export async function getProductSummaryService() {
  const [
    products,
    categories,
    inventories,
  ] = await Promise.all([
    countProducts(),
    countCategories(),
    findAllInventories(),
  ]);

  // Map inventory quantities by product ID
  const inventoryMap = new Map(
    inventories.map((inventory) => [
      inventory.productId,
      Number(inventory.quantity.toString()),
    ]),
  );

  // Calculate active products with low stock
  const lowStock = products.filter((product) => {
    if (!product.isActive) return false;

    const currentStock =
      inventoryMap.get(product.id) ?? 0;

    const minimumStock =
      Number(product.minimumStock.toString());

    return currentStock <= minimumStock;
  }).length;

  return {
    totalProducts: products.filter(
      (item) => item.isActive,
    ).length,

    totalCategories: categories.filter(
      (item) => item.isActive,
    ).length,

    inactiveProducts: products.filter(
      (item) => !item.isActive,
    ).length,

    lowStock,
  };
}

// ============================================
// REFERENCE VALIDATION
// ============================================

async function validateProductReferences(input: {
  categoryId?: string | null;
  baseUnitId?: string;
  caseId?: string | null;
}) {
  if (input.categoryId) {
    const category = await findCategoryById(
      input.categoryId,
    );

    if (!category || !category.isActive) {
      throw new AppError(
        "Selected category is unavailable.",
        400,
        "INVALID_CATEGORY",
      );
    }
  }

  if (input.baseUnitId) {
    const unit = await findUnitById(
      input.baseUnitId,
    );

    if (!unit || !unit.isActive) {
      throw new AppError(
        "Selected base unit is unavailable.",
        400,
        "INVALID_UNIT",
      );
    }
  }

  if (input.caseId) {
    const selectedCase = await findCaseById(
      input.caseId,
    );

    if (!selectedCase || !selectedCase.isActive) {
      throw new AppError(
        "Selected case is unavailable.",
        400,
        "INVALID_CASE",
      );
    }
  }
}