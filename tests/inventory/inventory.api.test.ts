
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const {
  requireAuth,
  apiSuccess,
  handleApiError,
  getInventoryService,
  getInventorySummaryService,
  getInventoryTransactionsService,
} = vi.hoisted(() => ({
  requireAuth: vi.fn(),
  apiSuccess: vi.fn(),
  handleApiError: vi.fn(),

  getInventoryService: vi.fn(),
  getInventorySummaryService: vi.fn(),
  getInventoryTransactionsService: vi.fn(),
}));

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();

  return {
    ...actual,
    connection: vi.fn().mockResolvedValue(undefined),
  };
});

vi.mock("@/lib/auth/session", () => ({
  requireAuth,
}));

vi.mock("@/lib/errors/api-handler", () => ({
  apiSuccess,
  handleApiError,
}));

vi.mock("@/modules/inventory/inventory.service", () => ({
  getInventoryService,
  getInventorySummaryService,
  getInventoryTransactionsService,
}));

import {
  GET as getInventory,
} from "@/app/api/v1/inventory/route";

import {
  GET as getInventorySummary,
} from "@/app/api/v1/inventory/summary/route";

import {
  GET as getInventoryTransactions,
} from "@/app/api/v1/inventory/[productId]/transactions/route";

// ============================================
// TEST DATA
// ============================================

const user = {
  id: "550e8400-e29b-41d4-a716-446655440010",
};

const productId = "550e8400-e29b-41d4-a716-446655440001";

const inventoryResult = {
  items: [
    {
      productId,
      productName: "Nice Biscuit",
      sku: "NI-001",
      categoryId: "550e8400-e29b-41d4-a716-446655440002",
      categoryName: "Biscuit",
      unitId: "550e8400-e29b-41d4-a716-446655440003",
      unitName: "Packet",
      quantity: "100",
      minimumStock: "20",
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

const inventorySummaryResult = {
  stockItems: 10,
  stockValue: "250000",
  lowStock: 2,
  outOfStock: 1,
};

const transactionResult = {
  items: [
    {
      id: "550e8400-e29b-41d4-a716-446655440004",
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
      createdById: user.id,
    },
  ],
  pagination: {
    page: 1,
    limit: 10,
    totalItems: 1,
    totalPages: 1,
  },
};

// ============================================
// HELPERS
// ============================================

function createRequest(url: string) {
  return new NextRequest(url);
}

function createRouteContext(productId: string) {
  return {
    params: Promise.resolve({ productId }),
  };
}

function createError(message: string) {
  return new Error(message);
}

// ============================================
// TEST SETUP
// ============================================

beforeEach(() => {
  vi.clearAllMocks();

  requireAuth.mockResolvedValue(user);

  apiSuccess.mockImplementation(
    (message, data, status = 200) =>
      Response.json(
        {
          success: true,
          message,
          data,
        },
        { status },
      ),
  );

  handleApiError.mockImplementation(
    (error: Error) =>
      Response.json(
        {
          success: false,
          message: error.message,
        },
        { status: 400 },
      ),
  );

  getInventoryService.mockResolvedValue(inventoryResult);

  getInventorySummaryService.mockResolvedValue(
    inventorySummaryResult,
  );

  getInventoryTransactionsService.mockResolvedValue(
    transactionResult,
  );
});

// ============================================
// GET INVENTORY
// ============================================

describe("GET /api/v1/inventory", () => {
  it("returns inventory successfully", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/inventory",
    );

    const response = await getInventory(request);
    const result = await response.json();

    expect(response.status).toBe(200);
    expect(result.success).toBe(true);

    expect(getInventoryService).toHaveBeenCalled();

    expect(apiSuccess).toHaveBeenCalledWith(
      "Inventory retrieved successfully.",
      inventoryResult,
    );
  });

  it("passes search parameters to the service", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/inventory?search=biscuit",
    );

    await getInventory(request);

    expect(getInventoryService).toHaveBeenCalledWith(
      expect.objectContaining({
        search: "biscuit",
        page: 1,
        limit: 10,
      }),
    );
  });

  it("passes category filter to the service", async () => {
    const categoryId =
      "550e8400-e29b-41d4-a716-446655440002";

    const request = createRequest(
      `http://localhost:3000/api/v1/inventory?categoryId=${categoryId}`,
    );

    await getInventory(request);

    expect(getInventoryService).toHaveBeenCalledWith(
      expect.objectContaining({
        categoryId,
      }),
    );
  });

  it("passes pagination parameters to the service", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/inventory?page=2&limit=20",
    );

    await getInventory(request);

    expect(getInventoryService).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 2,
        limit: 20,
      }),
    );
  });

  it("rejects invalid query parameters", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/inventory?page=invalid",
    );

    const response = await getInventory(request);

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
    expect(getInventoryService).not.toHaveBeenCalled();
  });

  it("rejects invalid category ID", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/inventory?categoryId=invalid-id",
    );

    const response = await getInventory(request);

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
    expect(getInventoryService).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated requests", async () => {
    requireAuth.mockRejectedValueOnce(
      createError("Unauthorized"),
    );

    const request = createRequest(
      "http://localhost:3000/api/v1/inventory",
    );

    const response = await getInventory(request);

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
    expect(getInventoryService).not.toHaveBeenCalled();
  });

  it("handles inventory service errors", async () => {
    getInventoryService.mockRejectedValueOnce(
      createError("Inventory loading failed."),
    );

    const request = createRequest(
      "http://localhost:3000/api/v1/inventory",
    );

    const response = await getInventory(request);

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
  });
});

// ============================================
// GET INVENTORY SUMMARY
// ============================================

describe("GET /api/v1/inventory/summary", () => {
  it("returns inventory summary successfully", async () => {
    const response = await getInventorySummary();
    const result = await response.json();

    expect(response.status).toBe(200);
    expect(result.success).toBe(true);

    expect(getInventorySummaryService).toHaveBeenCalled();

    expect(apiSuccess).toHaveBeenCalledWith(
      "Inventory summary retrieved successfully.",
      inventorySummaryResult,
    );
  });

  it("rejects unauthenticated requests", async () => {
    requireAuth.mockRejectedValueOnce(
      createError("Unauthorized"),
    );

    const response = await getInventorySummary();

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
    expect(getInventorySummaryService).not.toHaveBeenCalled();
  });

  it("handles summary service errors", async () => {
    getInventorySummaryService.mockRejectedValueOnce(
      createError("Summary loading failed."),
    );

    const response = await getInventorySummary();

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
  });
});

// ============================================
// GET INVENTORY TRANSACTIONS
// ============================================

describe(
  "GET /api/v1/inventory/:productId/transactions",
  () => {
    it("returns stock transactions successfully", async () => {
      const request = createRequest(
        `http://localhost:3000/api/v1/inventory/${productId}/transactions`,
      );

      const response = await getInventoryTransactions(
        request,
        createRouteContext(productId),
      );

      const result = await response.json();

      expect(response.status).toBe(200);
      expect(result.success).toBe(true);

      expect(getInventoryTransactionsService).toHaveBeenCalledWith(
        productId,
        {
          page: 1,
          limit: 10,
        },
      );

      expect(apiSuccess).toHaveBeenCalledWith(
        "Stock transactions retrieved successfully.",
        transactionResult,
      );
    });

    it("passes pagination parameters to the service", async () => {
      const request = createRequest(
        `http://localhost:3000/api/v1/inventory/${productId}/transactions?page=2&limit=25`,
      );

      await getInventoryTransactions(
        request,
        createRouteContext(productId),
      );

      expect(getInventoryTransactionsService).toHaveBeenCalledWith(
        productId,
        {
          page: 2,
          limit: 25,
        },
      );
    });

    it("rejects invalid pagination parameters", async () => {
      const request = createRequest(
        `http://localhost:3000/api/v1/inventory/${productId}/transactions?page=0`,
      );

      const response = await getInventoryTransactions(
        request,
        createRouteContext(productId),
      );

      expect(response.status).toBe(400);
      expect(handleApiError).toHaveBeenCalled();

      expect(
        getInventoryTransactionsService,
      ).not.toHaveBeenCalled();
    });

    it("rejects unauthenticated requests", async () => {
      requireAuth.mockRejectedValueOnce(
        createError("Unauthorized"),
      );

      const request = createRequest(
        `http://localhost:3000/api/v1/inventory/${productId}/transactions`,
      );

      const response = await getInventoryTransactions(
        request,
        createRouteContext(productId),
      );

      expect(response.status).toBe(400);
      expect(handleApiError).toHaveBeenCalled();

      expect(
        getInventoryTransactionsService,
      ).not.toHaveBeenCalled();
    });

    it("handles product not found errors", async () => {
      getInventoryTransactionsService.mockRejectedValueOnce(
        createError("Product not found."),
      );

      const request = createRequest(
        `http://localhost:3000/api/v1/inventory/${productId}/transactions`,
      );

      const response = await getInventoryTransactions(
        request,
        createRouteContext(productId),
      );

      expect(response.status).toBe(400);
      expect(handleApiError).toHaveBeenCalled();
    });

    it("handles transaction service errors", async () => {
      getInventoryTransactionsService.mockRejectedValueOnce(
        createError("Transaction loading failed."),
      );

      const request = createRequest(
        `http://localhost:3000/api/v1/inventory/${productId}/transactions`,
      );

      const response = await getInventoryTransactions(
        request,
        createRouteContext(productId),
      );

      expect(response.status).toBe(400);
      expect(handleApiError).toHaveBeenCalled();
    });
  },
);
