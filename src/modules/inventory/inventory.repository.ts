import { db } from "@/prisma/db";
import { BigNumber } from "@prisma/orm-postgres/runtime";

import type {
  InventoryItem,
  InventoryListQuery,
  InventoryListResponse,
  InventoryStatus,
  InventorySummary,
  InventoryTransactionItem,
  InventoryTransactionQuery,
  InventoryTransactionResponse,
} from "./inventory.types";

function decimal(value: unknown): BigNumber {
  return new BigNumber(String(value ?? 0));
}

function numberString(value: unknown): string {
  return String(value ?? 0);
}

function getInventoryStatus(
  quantity: BigNumber,
  minimumStock: BigNumber,
): InventoryStatus {
  if (quantity.isLessThanOrEqualTo(0)) {
    return "OUT_OF_STOCK";
  }

  if (quantity.isLessThanOrEqualTo(minimumStock)) {
    return "LOW_STOCK";
  }

  return "IN_STOCK";
}

export async function getInventory(
  query: InventoryListQuery,
): Promise<InventoryListResponse> {
  const [products, categories, units, inventories] =
    await Promise.all([
      db.orm.public.Product.all(),
      db.orm.public.Category.all(),
      db.orm.public.Unit.all(),
      db.orm.public.Inventory.all(),
    ]);

  const categoryMap = new Map(
    categories.map((category) => [
      String(category.id),
      category,
    ]),
  );

  const unitMap = new Map(
    units.map((unit) => [
      String(unit.id),
      unit,
    ]),
  );

  const inventoryMap = new Map(
    inventories.map((inventory) => [
      String(inventory.productId),
      inventory,
    ]),
  );

  const search = query.search?.toLowerCase().trim();

  let items: InventoryItem[] = products
    .filter((product) => product.isActive)
    .map((product) => {
      const inventory = inventoryMap.get(
        String(product.id),
      );

      const category = categoryMap.get(
        String(product.categoryId),
      );

      const unit = unitMap.get(
        String(product.baseUnitId),
      );

      const quantity = decimal(inventory?.quantity);
      const minimumStock = decimal(product.minimumStock);

      const averageCost = decimal(
        inventory?.averageCost,
      );

      const stockValue = decimal(
        inventory?.stockValue,
      );

      return {
        productId: String(product.id),
        productName: product.productName,
        sku: product.sku,
        categoryId: String(product.categoryId),
        categoryName: category?.categoryName ?? "",
        unitId: String(product.baseUnitId),
        unitName: unit?.unitName ?? "",
        quantity: numberString(quantity),
        minimumStock: numberString(minimumStock),
        averageCost: numberString(averageCost),
        stockValue: numberString(stockValue),
        status: getInventoryStatus(
          quantity,
          minimumStock,
        ),
      };
    });

  if (search) {
    items = items.filter(
      (item) =>
        item.productName.toLowerCase().includes(search) ||
        item.sku.toLowerCase().includes(search),
    );
  }

  if (query.categoryId) {
    items = items.filter(
      (item) => item.categoryId === query.categoryId,
    );
  }

  items.sort((a, b) =>
    a.productName.localeCompare(b.productName),
  );

  const totalItems = items.length;
  const totalPages = Math.ceil(
    totalItems / query.limit,
  );

  const startIndex =
    (query.page - 1) * query.limit;

  const paginatedItems = items.slice(
    startIndex,
    startIndex + query.limit,
  );

  return {
    items: paginatedItems,
    pagination: {
      page: query.page,
      limit: query.limit,
      totalItems,
      totalPages,
    },
  };
}

export async function getInventorySummary(): Promise<InventorySummary> {
  const [products, inventories] = await Promise.all([
    db.orm.public.Product.all(),
    db.orm.public.Inventory.all(),
  ]);

  const activeProducts = products.filter(
    (product) => product.isActive,
  );

  const inventoryMap = new Map(
    inventories.map((inventory) => [
      String(inventory.productId),
      inventory,
    ]),
  );

  let stockValue = new BigNumber(0);
  let lowStock = 0;
  let outOfStock = 0;

  for (const product of activeProducts) {
    const inventory = inventoryMap.get(
      String(product.id),
    );

    const quantity = decimal(inventory?.quantity);
    const minimumStock = decimal(product.minimumStock);

    stockValue = stockValue.plus(
      decimal(inventory?.stockValue),
    );

    const status = getInventoryStatus(
      quantity,
      minimumStock,
    );

    if (status === "LOW_STOCK") {
      lowStock++;
    }

    if (status === "OUT_OF_STOCK") {
      outOfStock++;
    }
  }

  return {
    stockItems: activeProducts.length,
    stockValue: numberString(stockValue),
    lowStock,
    outOfStock,
  };
}

export async function getInventoryTransactions(
  productId: string,
  query: InventoryTransactionQuery,
): Promise<InventoryTransactionResponse> {
  const product = await db.orm.public.Product
    .where({ id: productId })
    .first();

  if (!product) {
    throw new Error("Product not found.");
  }

  const transactions = await db.orm.public.StockTransaction
    .where({ productId })
    .all();

  const sortedTransactions = [...transactions].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() -
      new Date(a.createdAt).getTime(),
  );

  const totalItems = sortedTransactions.length;

  const totalPages = Math.ceil(
    totalItems / query.limit,
  );

  const startIndex =
    (query.page - 1) * query.limit;

  const paginatedTransactions = sortedTransactions.slice(
    startIndex,
    startIndex + query.limit,
  );

  const items: InventoryTransactionItem[] =
    paginatedTransactions.map((transaction) => ({
      id: String(transaction.id),
      transactionType: transaction.transactionType,
      referenceType: transaction.referenceType ?? null,
      referenceId: transaction.referenceId
        ? String(transaction.referenceId)
        : null,
      quantityIn: numberString(transaction.quantityIn),
      quantityOut: numberString(transaction.quantityOut),
      unitCost:
        transaction.unitCost == null
          ? null
          : numberString(transaction.unitCost),
      totalCost:
        transaction.totalCost == null
          ? null
          : numberString(transaction.totalCost),
      balanceAfter: numberString(
        transaction.balanceAfter,
      ),
      notes: transaction.notes ?? null,
      createdAt: transaction.createdAt,
      createdById: transaction.createdById
        ? String(transaction.createdById)
        : null,
    }));

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      totalItems,
      totalPages,
    },
  };
}