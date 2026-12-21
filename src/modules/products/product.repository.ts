import { db } from "@/prisma/db";
import { BigNumber } from "@prisma/orm-postgres/runtime";

import type {
  CreateProductInput,
  UpdateProductInput,
} from "./product.types";

// ============================================
// PRODUCT
// ============================================

export async function findProductById(id: string) {
  return db.orm.public.Product
    .where({ id })
    .first();
}

export async function findProductBySku(sku: string) {
  return db.orm.public.Product
    .where({ sku })
    .first();
}

export async function findProductBySkuExceptId(
  sku: string,
  id: string,
) {
  return db.orm.public.Product
    .where({ sku })
    .where((product) => product.id.neq(id))
    .first();
}

// ============================================
// CREATE PRODUCT
// ============================================

export async function createProduct(
  data: CreateProductInput,
  createdById: string,
) {
  return db.orm.public.Product.create({
    productName: data.productName,
    sku: data.sku,

    categoryId: data.categoryId ?? null,
    baseUnitId: data.baseUnitId,
    caseId: data.caseId ?? null,

    unitsPerCase: new BigNumber(
      String(data.unitsPerCase ?? 0),
    ),

    minimumStock: new BigNumber(
      String(data.minimumStock ?? 0),
    ),

    sellingPrice: new BigNumber(
      String(data.sellingPrice ?? 0),
    ),

    isActive: true,
    createdById,
  });
}

// ============================================
// UPDATE PRODUCT
// ============================================

export async function updateProduct(
  id: string,
  data: UpdateProductInput,
) {
  const updateData = {
    ...(data.productName !== undefined && {
      productName: data.productName,
    }),

    ...(data.sku !== undefined && {
      sku: data.sku,
    }),

    ...(data.categoryId !== undefined && {
      categoryId: data.categoryId,
    }),

    ...(data.baseUnitId !== undefined && {
      baseUnitId: data.baseUnitId,
    }),

    ...(data.caseId !== undefined && {
      caseId: data.caseId,
    }),

    ...(data.unitsPerCase !== undefined && {
      unitsPerCase: new BigNumber(
        String(data.unitsPerCase),
      ),
    }),

    ...(data.minimumStock !== undefined && {
      minimumStock: new BigNumber(
        String(data.minimumStock),
      ),
    }),

    ...(data.sellingPrice !== undefined && {
      sellingPrice: new BigNumber(
        String(data.sellingPrice),
      ),
    }),

    ...(data.isActive !== undefined && {
      isActive: data.isActive,
    }),
  };

  return db.orm.public.Product
    .where({ id })
    .updateFirst(updateData);
}

// ============================================
// SOFT DELETE PRODUCT
// ============================================

export async function softDeleteProduct(id: string) {
  return db.orm.public.Product
    .where({ id })
    .where({ isActive: true })
    .updateFirst({
      isActive: false,
    });
}

// ============================================
// GET ALL PRODUCTS
// ============================================

export async function findAllProducts() {
  return db.orm.public.Product
    .orderBy((product) => product.createdAt.desc())
    .all();
}

export async function countProducts() {
  return db.orm.public.Product.all();
}

// ============================================
// CATEGORY
// ============================================

export async function findCategoryById(id: string) {
  return db.orm.public.Category
    .where({ id })
    .first();
}

export async function findActiveCategories() {
  return db.orm.public.Category
    .where({ isActive: true })
    .all();
}

export async function countCategories() {
  return db.orm.public.Category.all();
}

// ============================================
// UNIT
// ============================================

export async function findUnitById(id: string) {
  return db.orm.public.Unit
    .where({ id })
    .first();
}

export async function findActiveUnits() {
  return db.orm.public.Unit
    .where({ isActive: true })
    .all();
}

// ============================================
// CASE
// ============================================

export async function findCaseById(id: string) {
  return db.orm.public.Case
    .where({ id })
    .first();
}

export async function findActiveCases() {
  return db.orm.public.Case
    .where({ isActive: true })
    .all();
}

// ============================================
// INVENTORY
// ============================================

export async function findAllInventories() {
  return db.orm.public.Inventory.all();
}
