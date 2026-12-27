
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getInventoryMock,
  getInventorySummaryMock,
  getInventoryTransactionsMock,
} = vi.hoisted(() => ({
  getInventoryMock: vi.fn(),
  getInventorySummaryMock: vi.fn(),
  getInventoryTransactionsMock: vi.fn(),
}));

vi.mock("@/modules/inventory/inventory.repository", () => ({
  getInventory: getInventoryMock,
  getInventorySummary: getInventorySummaryMock,
  getInventoryTransactions: getInventoryTransactionsMock,
}));

import {
  getInventoryService,
  getInventorySummaryService,
  getInventoryTransactionsService,
} from "@/modules/inventory/inventory.service";

import type {
  InventoryListQuery,
  InventoryTransactionQuery,
} from "@/modules/inventory/inventory.types";

describe("Inventory Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getInventoryService", () => {
    const query: InventoryListQuery = {
      search: "biscuit",
      categoryId: "11111111-1111-4111-8111-111111111111",
      page: 1,
      limit: 10,
    };

    it("returns inventory list successfully", async () => {
      const expectedResult = {
        items: [
          {
            productId: "product-1",
            productName: "Cream Biscuit",
            sku: "BIS-001",
            categoryId: "category-1",
            categoryName: "Biscuit",
            unitId: "unit-1",
            unitName: "Packet",
            quantity: "100",
            minimumStock: "10",
            averageCost: "50",
            stockValue: "5000",
            status: "IN_STOCK",
          },
        ],
        pagination: {
          page: 1,
          limit: 10,
          totalItems: 1,
          totalPages: 1,
        },
      };

      getInventoryMock.mockResolvedValue(expectedResult);

      const result = await getInventoryService(query);

      expect(result).toEqual(expectedResult);
    });

    it("returns an empty inventory list", async () => {
      const expectedResult = {
        items: [],
        pagination: {
          page: 1,
          limit: 10,
          totalItems: 0,
          totalPages: 0,
        },
      };

      getInventoryMock.mockResolvedValue(expectedResult);

      const result = await getInventoryService({
        page: 1,
        limit: 10,
      });

      expect(result).toEqual(expectedResult);
    });

    it("propagates repository errors", async () => {
      getInventoryMock.mockRejectedValue(
        new Error("Database connection failed."),
      );

      await expect(
        getInventoryService(query),
      ).rejects.toThrow("Database connection failed.");
    });
  });

  describe("getInventorySummaryService", () => {
    it("returns inventory summary successfully", async () => {
      const expectedResult = {
        stockItems: 20,
        stockValue: "150000",
        lowStock: 5,
        outOfStock: 2,
      };

      getInventorySummaryMock.mockResolvedValue(expectedResult);

      const result = await getInventorySummaryService();

      expect(result).toEqual(expectedResult);
    });

    it("returns zero values when inventory is empty", async () => {
      const expectedResult = {
        stockItems: 0,
        stockValue: "0",
        lowStock: 0,
        outOfStock: 0,
      };

      getInventorySummaryMock.mockResolvedValue(expectedResult);

      const result = await getInventorySummaryService();

      expect(result).toEqual(expectedResult);
    });

    it("propagates repository errors", async () => {
      getInventorySummaryMock.mockRejectedValue(
        new Error("Failed to retrieve inventory summary."),
      );

      await expect(
        getInventorySummaryService(),
      ).rejects.toThrow("Failed to retrieve inventory summary.");
    });
  });

  describe("getInventoryTransactionsService", () => {
    const productId = "product-1";

    const query: InventoryTransactionQuery = {
      page: 1,
      limit: 10,
    };

    it("returns stock transactions successfully", async () => {
      const expectedResult = {
        items: [
          {
            id: "transaction-1",
            transactionType: "PURCHASE",
            referenceType: "PURCHASE",
            referenceId: "purchase-1",
            quantityIn: "100",
            quantityOut: "0",
            unitCost: "50",
            totalCost: "5000",
            balanceAfter: "100",
            notes: "PUR-00001",
            createdAt: new Date("2026-12-25T10:00:00.000Z"),
            createdById: "user-1",
          },
        ],
        pagination: {
          page: 1,
          limit: 10,
          totalItems: 1,
          totalPages: 1,
        },
      };

      getInventoryTransactionsMock.mockResolvedValue(expectedResult);

      const result = await getInventoryTransactionsService(
        productId,
        query,
      );

      expect(result).toEqual(expectedResult);
    });

    it("returns an empty transaction list", async () => {
      const expectedResult = {
        items: [],
        pagination: {
          page: 1,
          limit: 10,
          totalItems: 0,
          totalPages: 0,
        },
      };

      getInventoryTransactionsMock.mockResolvedValue(expectedResult);

      const result = await getInventoryTransactionsService(
        productId,
        query,
      );

      expect(result).toEqual(expectedResult);
    });

    it("propagates product not found errors", async () => {
      getInventoryTransactionsMock.mockRejectedValue(
        new Error("Product not found."),
      );

      await expect(
        getInventoryTransactionsService(productId, query),
      ).rejects.toThrow("Product not found.");
    });

    it("propagates repository errors", async () => {
      getInventoryTransactionsMock.mockRejectedValue(
        new Error("Database connection failed."),
      );

      await expect(
        getInventoryTransactionsService(productId, query),
      ).rejects.toThrow("Database connection failed.");
    });
  });
});
