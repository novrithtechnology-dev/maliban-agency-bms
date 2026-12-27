
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const create = vi.fn();
  const first = vi.fn();
  const all = vi.fn();
  const updateFirst = vi.fn();
  const deleteAll = vi.fn();
  const where = vi.fn();

  const model = () => ({
    where,
    first,
    all,
    create,
    updateFirst,
    deleteAll,
  });

  const models = {
    Product: model(),
    Category: model(),
    Unit: model(),
    Inventory: model(),
    StockTransaction: model(),
  };

  const orm = {
    public: models,
  };

  return {
    create,
    first,
    all,
    updateFirst,
    deleteAll,
    where,
    models,
    orm,
  };
});

vi.mock("@/prisma/db", () => ({
  db: {
    orm: mocks.orm,
  },
}));

import {
  getInventory,
  getInventorySummary,
  getInventoryTransactions,
} from "@/modules/inventory/inventory.repository";

const productId =
  "550e8400-e29b-41d4-a716-446655440001";

const categoryId =
  "550e8400-e29b-41d4-a716-446655440002";

const unitId =
  "550e8400-e29b-41d4-a716-446655440003";

const transactionId =
  "550e8400-e29b-41d4-a716-446655440004";

const product = {
  id: productId,
  productName: "Nice Biscuit",
  sku: "NI-001",
  categoryId,
  baseUnitId: unitId,
  minimumStock: "20",
  isActive: true,
};

const category = {
  id: categoryId,
  categoryName: "Biscuit",
  isActive: true,
};

const unit = {
  id: unitId,
  unitName: "Packet",
  isActive: true,
};

const inventory = {
  id: "550e8400-e29b-41d4-a716-446655440005",
  productId,
  quantity: "100",
  averageCost: "50",
  stockValue: "5000",
};

function setupModelMocks() {
  mocks.where.mockImplementation(() => ({
    where: mocks.where,
    first: mocks.first,
    all: mocks.all,
    updateFirst: mocks.updateFirst,
    deleteAll: mocks.deleteAll,
  }));
}

function resetModels() {
  vi.resetAllMocks();
  setupModelMocks();
}

describe("Inventory Repository", () => {
  beforeEach(() => {
    resetModels();
  });

  // ============================================
  // GET INVENTORY
  // ============================================

  describe("getInventory", () => {
    it("returns an empty inventory list", async () => {
      mocks.all
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      const result = await getInventory({
        page: 1,
        limit: 10,
      });

      expect(result.items).toEqual([]);
      expect(result.pagination.totalItems).toBe(0);
      expect(result.pagination.totalPages).toBe(0);
    });

    it("returns active products with inventory details", async () => {
      mocks.all
        .mockResolvedValueOnce([product])
        .mockResolvedValueOnce([category])
        .mockResolvedValueOnce([unit])
        .mockResolvedValueOnce([inventory]);

      const result = await getInventory({
        page: 1,
        limit: 10,
      });

      expect(result.items).toHaveLength(1);

      expect(result.items[0]).toMatchObject({
        productId,
        productName: "Nice Biscuit",
        sku: "NI-001",
        categoryName: "Biscuit",
        unitName: "Packet",
        quantity: "100",
        minimumStock: "20",
        averageCost: "50",
        stockValue: "5000",
        status: "IN_STOCK",
      });
    });

    it("excludes inactive products", async () => {
      mocks.all
        .mockResolvedValueOnce([
          product,
          {
            ...product,
            id: "inactive-product",
            isActive: false,
          },
        ])
        .mockResolvedValueOnce([category])
        .mockResolvedValueOnce([unit])
        .mockResolvedValueOnce([inventory]);

      const result = await getInventory({
        page: 1,
        limit: 10,
      });

      expect(result.items).toHaveLength(1);
      expect(result.items[0].productId).toBe(productId);
    });

    it("returns zero quantity when inventory record does not exist", async () => {
      mocks.all
        .mockResolvedValueOnce([product])
        .mockResolvedValueOnce([category])
        .mockResolvedValueOnce([unit])
        .mockResolvedValueOnce([]);

      const result = await getInventory({
        page: 1,
        limit: 10,
      });

      expect(result.items[0]).toMatchObject({
        quantity: "0",
        averageCost: "0",
        stockValue: "0",
        status: "OUT_OF_STOCK",
      });
    });

    it("searches products by name", async () => {
      mocks.all
        .mockResolvedValueOnce([
          product,
          {
            ...product,
            id: "another-product",
            productName: "Chocolate Cake",
            sku: "CA-001",
          },
        ])
        .mockResolvedValueOnce([category])
        .mockResolvedValueOnce([unit])
        .mockResolvedValueOnce([inventory]);

      const result = await getInventory({
        search: "biscuit",
        page: 1,
        limit: 10,
      });

      expect(result.items).toHaveLength(1);
      expect(result.items[0].productName).toBe("Nice Biscuit");
    });

    it("searches products by SKU", async () => {
      mocks.all
        .mockResolvedValueOnce([
          product,
          {
            ...product,
            id: "another-product",
            productName: "Chocolate Cake",
            sku: "CA-001",
          },
        ])
        .mockResolvedValueOnce([category])
        .mockResolvedValueOnce([unit])
        .mockResolvedValueOnce([inventory]);

      const result = await getInventory({
        search: "NI-001",
        page: 1,
        limit: 10,
      });

      expect(result.items).toHaveLength(1);
      expect(result.items[0].sku).toBe("NI-001");
    });

    it("filters products by category", async () => {
      const anotherCategoryId =
        "550e8400-e29b-41d4-a716-446655440006";

      mocks.all
        .mockResolvedValueOnce([
          product,
          {
            ...product,
            id: "another-product",
            categoryId: anotherCategoryId,
          },
        ])
        .mockResolvedValueOnce([
          category,
          {
            id: anotherCategoryId,
            categoryName: "Cake",
          },
        ])
        .mockResolvedValueOnce([unit])
        .mockResolvedValueOnce([inventory]);

      const result = await getInventory({
        categoryId,
        page: 1,
        limit: 10,
      });

      expect(result.items).toHaveLength(1);
      expect(result.items[0].categoryId).toBe(categoryId);
    });

    it("calculates pagination correctly", async () => {
      const products = Array.from(
        { length: 15 },
        (_, index) => ({
          ...product,
          id: `product-${index}`,
          productName: `Product ${index}`,
          sku: `SKU-${index}`,
        }),
      );

      mocks.all
        .mockResolvedValueOnce(products)
        .mockResolvedValueOnce([category])
        .mockResolvedValueOnce([unit])
        .mockResolvedValueOnce([]);

      const result = await getInventory({
        page: 2,
        limit: 10,
      });

      expect(result.items).toHaveLength(5);
      expect(result.pagination.totalItems).toBe(15);
      expect(result.pagination.totalPages).toBe(2);
      expect(result.pagination.page).toBe(2);
    });

    it("sorts products alphabetically by name", async () => {
      mocks.all
        .mockResolvedValueOnce([
          {
            ...product,
            id: "product-b",
            productName: "Zebra Biscuit",
          },
          {
            ...product,
            id: "product-a",
            productName: "Apple Biscuit",
          },
        ])
        .mockResolvedValueOnce([category])
        .mockResolvedValueOnce([unit])
        .mockResolvedValueOnce([]);

      const result = await getInventory({
        page: 1,
        limit: 10,
      });

      expect(result.items[0].productName).toBe("Apple Biscuit");
      expect(result.items[1].productName).toBe("Zebra Biscuit");
    });

    it("identifies low stock products", async () => {
      mocks.all
        .mockResolvedValueOnce([product])
        .mockResolvedValueOnce([category])
        .mockResolvedValueOnce([unit])
        .mockResolvedValueOnce([
          {
            ...inventory,
            quantity: "10",
          },
        ]);

      const result = await getInventory({
        page: 1,
        limit: 10,
      });

      expect(result.items[0].status).toBe("LOW_STOCK");
    });

    it("identifies out of stock products", async () => {
      mocks.all
        .mockResolvedValueOnce([product])
        .mockResolvedValueOnce([category])
        .mockResolvedValueOnce([unit])
        .mockResolvedValueOnce([
          {
            ...inventory,
            quantity: "0",
          },
        ]);

      const result = await getInventory({
        page: 1,
        limit: 10,
      });

      expect(result.items[0].status).toBe("OUT_OF_STOCK");
    });
  });

  // ============================================
  // GET INVENTORY SUMMARY
  // ============================================

  describe("getInventorySummary", () => {
    it("calculates inventory dashboard summary", async () => {
      const products = [
        product,
        {
          ...product,
          id: "low-stock-product",
          productName: "Low Stock Product",
          minimumStock: "10",
        },
        {
          ...product,
          id: "out-of-stock-product",
          productName: "Out of Stock Product",
        },
      ];

      const inventories = [
        inventory,
        {
          ...inventory,
          id: "inventory-low",
          productId: "low-stock-product",
          quantity: "5",
          stockValue: "250",
        },
        {
          ...inventory,
          id: "inventory-out",
          productId: "out-of-stock-product",
          quantity: "0",
          stockValue: "0",
        },
      ];

      mocks.all
        .mockResolvedValueOnce(products)
        .mockResolvedValueOnce(inventories);

      const result = await getInventorySummary();

      expect(result.stockItems).toBe(3);
      expect(result.stockValue).toBe("5250");
      expect(result.lowStock).toBe(1);
      expect(result.outOfStock).toBe(1);
    });

    it("excludes inactive products from summary", async () => {
      mocks.all
        .mockResolvedValueOnce([
          product,
          {
            ...product,
            id: "inactive-product",
            isActive: false,
          },
        ])
        .mockResolvedValueOnce([inventory]);

      const result = await getInventorySummary();

      expect(result.stockItems).toBe(1);
      expect(result.stockValue).toBe("5000");
    });

    it("returns zero values when there is no data", async () => {
      mocks.all
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      const result = await getInventorySummary();

      expect(result).toEqual({
        stockItems: 0,
        stockValue: "0",
        lowStock: 0,
        outOfStock: 0,
      });
    });
  });

  // ============================================
  // GET INVENTORY TRANSACTIONS
  // ============================================

  describe("getInventoryTransactions", () => {
    it("rejects when product does not exist", async () => {
      mocks.first.mockResolvedValueOnce(null);

      await expect(
        getInventoryTransactions(productId, {
          page: 1,
          limit: 10,
        }),
      ).rejects.toThrow("Product not found.");
    });

    it("returns product stock transactions", async () => {
      const transaction = {
        id: transactionId,
        productId,
        transactionType: "PURCHASE",
        referenceType: "PURCHASE",
        referenceId: "purchase-id",
        quantityIn: "60",
        quantityOut: "0",
        unitCost: "100",
        totalCost: "6000",
        balanceAfter: "160",
        notes: "PUR-00001",
        createdAt: new Date("2026-12-24T10:00:00"),
        createdById: "user-id",
      };

      mocks.first.mockResolvedValueOnce(product);
      mocks.all.mockResolvedValueOnce([transaction]);

      const result = await getInventoryTransactions(
        productId,
        {
          page: 1,
          limit: 10,
        },
      );

      expect(result.items).toHaveLength(1);

      expect(result.items[0]).toMatchObject({
        id: transactionId,
        transactionType: "PURCHASE",
        referenceType: "PURCHASE",
        quantityIn: "60",
        quantityOut: "0",
        unitCost: "100",
        totalCost: "6000",
        balanceAfter: "160",
      });
    });

    it("sorts transactions by newest first", async () => {
      const olderTransaction = {
        id: "transaction-old",
        productId,
        transactionType: "PURCHASE",
        referenceType: "PURCHASE",
        referenceId: null,
        quantityIn: "10",
        quantityOut: "0",
        unitCost: "50",
        totalCost: "500",
        balanceAfter: "10",
        notes: null,
        createdAt: new Date("2026-12-20T10:00:00"),
        createdById: null,
      };

      const newerTransaction = {
        ...olderTransaction,
        id: "transaction-new",
        createdAt: new Date("2026-12-24T10:00:00"),
      };

      mocks.first.mockResolvedValueOnce(product);
      mocks.all.mockResolvedValueOnce([
        olderTransaction,
        newerTransaction,
      ]);

      const result = await getInventoryTransactions(
        productId,
        {
          page: 1,
          limit: 10,
        },
      );

      expect(result.items[0].id).toBe("transaction-new");
      expect(result.items[1].id).toBe("transaction-old");
    });

    it("calculates transaction pagination correctly", async () => {
      const transactions = Array.from(
        { length: 15 },
        (_, index) => ({
          id: `transaction-${index}`,
          productId,
          transactionType: "PURCHASE",
          referenceType: "PURCHASE",
          referenceId: null,
          quantityIn: "10",
          quantityOut: "0",
          unitCost: "50",
          totalCost: "500",
          balanceAfter: "10",
          notes: null,
          createdAt: new Date(
            `2026-12-${String(index + 1).padStart(2, "0")}T10:00:00`,
          ),
          createdById: null,
        }),
      );

      mocks.first.mockResolvedValueOnce(product);
      mocks.all.mockResolvedValueOnce(transactions);

      const result = await getInventoryTransactions(
        productId,
        {
          page: 2,
          limit: 10,
        },
      );

      expect(result.items).toHaveLength(5);
      expect(result.pagination.totalItems).toBe(15);
      expect(result.pagination.totalPages).toBe(2);
      expect(result.pagination.page).toBe(2);
    });
  });
});
