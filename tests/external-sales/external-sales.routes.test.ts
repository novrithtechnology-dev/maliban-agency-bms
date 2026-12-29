
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const {
  requireAuth,
  apiSuccess,
  handleApiError,
  createExternalSaleService,
  getExternalSalesService,
  getExternalSaleByIdService,
  updateExternalSaleService,
  deleteExternalSaleService,
} = vi.hoisted(() => ({
  requireAuth: vi.fn(),
  apiSuccess: vi.fn(),
  handleApiError: vi.fn(),

  createExternalSaleService: vi.fn(),
  getExternalSalesService: vi.fn(),
  getExternalSaleByIdService: vi.fn(),
  updateExternalSaleService: vi.fn(),
  deleteExternalSaleService: vi.fn(),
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

vi.mock("@/modules/external-sales/external-sales.service", () => ({
  createExternalSaleService,
  getExternalSalesService,
  getExternalSaleByIdService,
  updateExternalSaleService,
  deleteExternalSaleService,
}));

import {
  GET as getExternalSales,
  POST as createExternalSale,
} from "@/app/api/v1/external-sales/route";

import {
  GET as getExternalSaleById,
  PATCH as updateExternalSale,
  DELETE as deleteExternalSale,
} from "@/app/api/v1/external-sales/[id]/route";

// ============================================
// TEST DATA
// ============================================

const user = {
  id: "550e8400-e29b-41d4-a716-446655440010",
};

const summaryId = "550e8400-e29b-41d4-a716-446655440001";

const createInput = {
  summaryDate: "2026-12-29",
  areaName: "Deiyandara",
  routeName: "Route 01",
  notes: "Test External Sale",
  items: [
    {
      dealerName: "ABC Stores",
      billNumber: "BILL-001",
      grossSale: 10000,
      discount: 500,
      marketReturn: 500,
      creditGiven: 2000,
      cashCollection: 5000,
      chequeNumber: "CHQ-001",
      chequeAmount: 2000,
    },
  ],
};

const summaryResult = {
  id: summaryId,
  summaryNumber: "ESS-00001",
  summaryDate: new Date("2026-12-29"),
  areaName: "Deiyandara",
  routeName: "Route 01",
  notes: "Test External Sale",
  createdAt: new Date("2026-12-29"),
  createdById: user.id,
  items: [
    {
      id: "550e8400-e29b-41d4-a716-446655440002",
      externalSaleId: summaryId,
      dealerName: "ABC Stores",
      billNumber: "BILL-001",
      grossSale: "10000",
      discount: "500",
      marketReturn: "500",
      rotation: "0",
      netSale: "9000",
      creditGiven: "2000",
      cashCollection: "5000",
      chequeNumber: "CHQ-001",
      chequeAmount: "2000",
    },
  ],
};

const listResult = {
  summaries: [],
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  },
};

// ============================================
// HELPERS
// ============================================

function createRequest(
  url: string,
  method = "GET",
  body?: unknown,
) {
  return new NextRequest(url, {
    method,
    ...(body !== undefined
      ? {
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        }
      : {}),
  });
}

function createRouteContext(id: string) {
  return {
    params: Promise.resolve({ id }),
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

  getExternalSalesService.mockResolvedValue(listResult);

  createExternalSaleService.mockResolvedValue(summaryResult);

  getExternalSaleByIdService.mockResolvedValue(summaryResult);

  updateExternalSaleService.mockResolvedValue({
    ...summaryResult,
    notes: "Updated External Sale",
  });

  deleteExternalSaleService.mockResolvedValue({
    id: summaryId,
  });
});

// ============================================
// GET EXTERNAL SALES
// ============================================

describe("GET /api/v1/external-sales", () => {
  it("returns External Sales successfully", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/external-sales",
    );

    const response = await getExternalSales(request);

    const result = await response.json();

    expect(response.status).toBe(200);
    expect(result.success).toBe(true);

    expect(getExternalSalesService).toHaveBeenCalled();

    expect(apiSuccess).toHaveBeenCalledWith(
      "External Sales retrieved successfully.",
      listResult,
    );
  });

  it("passes query parameters to the service", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/external-sales?page=2&limit=5&search=ABC&fromDate=2026-12-01&toDate=2026-12-29",
    );

    await getExternalSales(request);

    expect(getExternalSalesService).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 2,
        limit: 5,
        search: "ABC",
      }),
    );
  });

  it("rejects invalid query parameters", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/external-sales?page=invalid",
    );

    const response = await getExternalSales(request);

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();

    expect(getExternalSalesService).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated requests", async () => {
    requireAuth.mockRejectedValueOnce(
      createError("Unauthorized"),
    );

    const request = createRequest(
      "http://localhost:3000/api/v1/external-sales",
    );

    const response = await getExternalSales(request);

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();

    expect(getExternalSalesService).not.toHaveBeenCalled();
  });

  it("handles service errors", async () => {
    getExternalSalesService.mockRejectedValueOnce(
      createError("Database error"),
    );

    const request = createRequest(
      "http://localhost:3000/api/v1/external-sales",
    );

    const response = await getExternalSales(request);

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
  });
});

// ============================================
// CREATE EXTERNAL SALE
// ============================================

describe("POST /api/v1/external-sales", () => {
  it("creates an External Sale successfully", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/external-sales",
      "POST",
      createInput,
    );

    const response = await createExternalSale(request);

    expect(response.status).toBe(201);

    expect(createExternalSaleService).toHaveBeenCalledWith(
      expect.objectContaining({
        areaName: "Deiyandara",
        routeName: "Route 01",
        items: expect.any(Array),
      }),
      user.id,
    );

    expect(apiSuccess).toHaveBeenCalledWith(
      "External Sale created successfully.",
      summaryResult,
      201,
    );
  });

  it("rejects External Sale without dealer items", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/external-sales",
      "POST",
      {
        ...createInput,
        items: [],
      },
    );

    const response = await createExternalSale(request);

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();

    expect(createExternalSaleService).not.toHaveBeenCalled();
  });

  it("rejects invalid External Sale data", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/external-sales",
      "POST",
      {
        ...createInput,
        items: [
          {
            ...createInput.items[0],
            dealerName: "",
          },
        ],
      },
    );

    const response = await createExternalSale(request);

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();

    expect(createExternalSaleService).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated requests", async () => {
    requireAuth.mockRejectedValueOnce(
      createError("Unauthorized"),
    );

    const request = createRequest(
      "http://localhost:3000/api/v1/external-sales",
      "POST",
      createInput,
    );

    const response = await createExternalSale(request);

    expect(handleApiError).toHaveBeenCalled();

    expect(createExternalSaleService).not.toHaveBeenCalled();
  });

  it("handles External Sale creation errors", async () => {
    createExternalSaleService.mockRejectedValueOnce(
      createError("External Sale number sequence is not configured."),
    );

    const request = createRequest(
      "http://localhost:3000/api/v1/external-sales",
      "POST",
      createInput,
    );

    const response = await createExternalSale(request);

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
  });
});

// ============================================
// GET EXTERNAL SALE BY ID
// ============================================

describe("GET /api/v1/external-sales/:id", () => {
  it("returns External Sale details successfully", async () => {
    const response = await getExternalSaleById(
      createRequest(
        `http://localhost:3000/api/v1/external-sales/${summaryId}`,
      ),
      createRouteContext(summaryId),
    );

    expect(response.status).toBe(200);

    expect(getExternalSaleByIdService).toHaveBeenCalledWith(
      summaryId,
    );

    expect(apiSuccess).toHaveBeenCalledWith(
      "External Sale retrieved successfully.",
      summaryResult,
    );
  });

  it("rejects invalid External Sale ID", async () => {
    const response = await getExternalSaleById(
      createRequest(
        "http://localhost:3000/api/v1/external-sales/invalid-id",
      ),
      createRouteContext("invalid-id"),
    );

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();

    expect(getExternalSaleByIdService).not.toHaveBeenCalled();
  });

  it("handles External Sale not found", async () => {
    getExternalSaleByIdService.mockRejectedValueOnce(
      createError("External Sale not found."),
    );

    const response = await getExternalSaleById(
      createRequest(
        `http://localhost:3000/api/v1/external-sales/${summaryId}`,
      ),
      createRouteContext(summaryId),
    );

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
  });

  it("rejects unauthenticated requests", async () => {
    requireAuth.mockRejectedValueOnce(
      createError("Unauthorized"),
    );

    const response = await getExternalSaleById(
      createRequest(
        `http://localhost:3000/api/v1/external-sales/${summaryId}`,
      ),
      createRouteContext(summaryId),
    );

    expect(handleApiError).toHaveBeenCalled();

    expect(getExternalSaleByIdService).not.toHaveBeenCalled();
  });
});

// ============================================
// UPDATE EXTERNAL SALE
// ============================================

describe("PATCH /api/v1/external-sales/:id", () => {
  it("updates an External Sale successfully", async () => {
    const updateInput = {
      notes: "Updated External Sale",
    };

    const request = createRequest(
      `http://localhost:3000/api/v1/external-sales/${summaryId}`,
      "PATCH",
      updateInput,
    );

    const response = await updateExternalSale(
      request,
      createRouteContext(summaryId),
    );

    expect(response.status).toBe(200);

    expect(updateExternalSaleService).toHaveBeenCalledWith(
      summaryId,
      expect.objectContaining({
        notes: "Updated External Sale",
      }),
    );

    expect(apiSuccess).toHaveBeenCalledWith(
      "External Sale updated successfully.",
      expect.objectContaining({
        notes: "Updated External Sale",
      }),
    );
  });

  it("rejects invalid External Sale ID", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/external-sales/invalid-id",
      "PATCH",
      {
        notes: "Updated",
      },
    );

    const response = await updateExternalSale(
      request,
      createRouteContext("invalid-id"),
    );

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();

    expect(updateExternalSaleService).not.toHaveBeenCalled();
  });

  it("rejects invalid update data", async () => {
    const request = createRequest(
      `http://localhost:3000/api/v1/external-sales/${summaryId}`,
      "PATCH",
      {
        items: [],
      },
    );

    const response = await updateExternalSale(
      request,
      createRouteContext(summaryId),
    );

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();

    expect(updateExternalSaleService).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated requests", async () => {
    requireAuth.mockRejectedValueOnce(
      createError("Unauthorized"),
    );

    const request = createRequest(
      `http://localhost:3000/api/v1/external-sales/${summaryId}`,
      "PATCH",
      {
        notes: "Updated",
      },
    );

    const response = await updateExternalSale(
      request,
      createRouteContext(summaryId),
    );

    expect(handleApiError).toHaveBeenCalled();

    expect(updateExternalSaleService).not.toHaveBeenCalled();
  });

  it("handles External Sale update errors", async () => {
    updateExternalSaleService.mockRejectedValueOnce(
      createError("External Sale not found."),
    );

    const request = createRequest(
      `http://localhost:3000/api/v1/external-sales/${summaryId}`,
      "PATCH",
      {
        notes: "Updated",
      },
    );

    const response = await updateExternalSale(
      request,
      createRouteContext(summaryId),
    );

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
  });
});

// ============================================
// DELETE EXTERNAL SALE
// ============================================

describe("DELETE /api/v1/external-sales/:id", () => {
  it("deletes an External Sale successfully", async () => {
    const response = await deleteExternalSale(
      createRequest(
        `http://localhost:3000/api/v1/external-sales/${summaryId}`,
        "DELETE",
      ),
      createRouteContext(summaryId),
    );

    expect(response.status).toBe(200);

    expect(deleteExternalSaleService).toHaveBeenCalledWith(
      summaryId,
    );

    expect(apiSuccess).toHaveBeenCalledWith(
      "External Sale deleted successfully.",
      {
        id: summaryId,
      },
    );
  });

  it("rejects invalid External Sale ID", async () => {
    const response = await deleteExternalSale(
      createRequest(
        "http://localhost:3000/api/v1/external-sales/invalid-id",
        "DELETE",
      ),
      createRouteContext("invalid-id"),
    );

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();

    expect(deleteExternalSaleService).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated requests", async () => {
    requireAuth.mockRejectedValueOnce(
      createError("Unauthorized"),
    );

    const response = await deleteExternalSale(
      createRequest(
        `http://localhost:3000/api/v1/external-sales/${summaryId}`,
        "DELETE",
      ),
      createRouteContext(summaryId),
    );

    expect(handleApiError).toHaveBeenCalled();

    expect(deleteExternalSaleService).not.toHaveBeenCalled();
  });

  it("handles External Sale deletion errors", async () => {
    deleteExternalSaleService.mockRejectedValueOnce(
      createError("External Sale not found."),
    );

    const response = await deleteExternalSale(
      createRequest(
        `http://localhost:3000/api/v1/external-sales/${summaryId}`,
        "DELETE",
      ),
      createRouteContext(summaryId),
    );

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
  });
});
