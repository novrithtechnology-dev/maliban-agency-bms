
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const {
  requireAuth,
  apiSuccess,
  handleApiError,
  createLoadingSummaryService,
  getLoadingSummariesService,
  getLoadingSummarySummaryService,
  getLoadingSummaryOptionsService,
  getLoadingSummaryByIdService,
  updateLoadingSummaryService,
  postLoadingSummaryService,
} = vi.hoisted(() => ({
  requireAuth: vi.fn(),
  apiSuccess: vi.fn(),
  handleApiError: vi.fn(),

  createLoadingSummaryService: vi.fn(),
  getLoadingSummariesService: vi.fn(),
  getLoadingSummarySummaryService: vi.fn(),
  getLoadingSummaryOptionsService: vi.fn(),
  getLoadingSummaryByIdService: vi.fn(),
  updateLoadingSummaryService: vi.fn(),
  postLoadingSummaryService: vi.fn(),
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

vi.mock("@/modules/loading-summary/loading-summary.service", () => ({
  createLoadingSummaryService,
  getLoadingSummariesService,
  getLoadingSummarySummaryService,
  getLoadingSummaryOptionsService,
  getLoadingSummaryByIdService,
  updateLoadingSummaryService,
  postLoadingSummaryService,
}));

import {
  GET as getLoadingSummaries,
  POST as createLoadingSummary,
} from "@/app/api/v1/loading-summaries/route";

import {
  GET as getLoadingSummaryOptions,
} from "@/app/api/v1/loading-summaries/options/route";

import {
  GET as getLoadingSummaryById,
  PATCH as updateLoadingSummary,
} from "@/app/api/v1/loading-summaries/[id]/route";

import {
  POST as postLoadingSummary,
} from "@/app/api/v1/loading-summaries/[id]/post/route";

// ============================================
// TEST DATA
// ============================================

const user = {
  id: "550e8400-e29b-41d4-a716-446655440010",
};

const salesRepId = "550e8400-e29b-41d4-a716-446655440001";
const productId = "550e8400-e29b-41d4-a716-446655440002";
const summaryId = "550e8400-e29b-41d4-a716-446655440003";

const createInput = {
  salesRepId,
  invoiceNumbers: "INV-001, INV-002",
  invoiceDate: "2026-12-28",
  remarks: "Test Loading Summary",
  items: [
    {
      productId,
      unitRate: 100,
      caseQuantity: 2,
      unitQuantity: 5,
      freeQuantity: 2,
      returnQuantity: 0,
      returnFreeQuantity: 0,
    },
  ],
};

const summaryResult = {
  id: summaryId,
  summaryNumber: "LDS-00001",
  salesRepId,
  invoiceNumbers: "INV-001, INV-002",
  invoiceDate: new Date("2026-12-28"),
  totalSalesAmount: "25000",
  totalReturnAmount: "0",
  netSalesAmount: "25000",
  status: "DRAFT",
};

const summaryOptions = {
  salesReps: [
    {
      id: salesRepId,
      repName: "Test Sales Rep",
    },
  ],
  products: [
    {
      id: productId,
      productName: "Test Product",
      sku: "TEST-001",
      baseUnit: "Unit",
      caseName: "Box",
      unitsPerCase: "10",
      sellingPrice: "100",
    },
  ],
};

const summaryDashboard = {
  totalSummaries: 1,
  draftSummaries: 1,
  postedSummaries: 0,
  totalSalesAmount: "0",
  totalReturnAmount: "0",
  netSalesAmount: "0",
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

  getLoadingSummariesService.mockResolvedValue({
    summaries: [],
    pagination: {
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 0,
    },
  });

  getLoadingSummarySummaryService.mockResolvedValue(
    summaryDashboard,
  );

  getLoadingSummaryOptionsService.mockResolvedValue(
    summaryOptions,
  );

  getLoadingSummaryByIdService.mockResolvedValue(
    summaryResult,
  );

  createLoadingSummaryService.mockResolvedValue(
    summaryResult,
  );

  updateLoadingSummaryService.mockResolvedValue({
    ...summaryResult,
    remarks: "Updated Loading Summary",
  });

  postLoadingSummaryService.mockResolvedValue({
    ...summaryResult,
    status: "POSTED",
    postedAt: new Date(),
    postedById: user.id,
  });
});

// ============================================
// GET LOADING SUMMARIES
// ============================================

describe("GET /api/v1/loading-summaries", () => {
  it("returns Loading Summaries with dashboard summary", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/loading-summaries",
    );

    const response = await getLoadingSummaries(request);
    const result = await response.json();

    expect(response.status).toBe(200);
    expect(result.success).toBe(true);

    expect(getLoadingSummariesService).toHaveBeenCalled();
    expect(getLoadingSummarySummaryService).toHaveBeenCalled();

    expect(apiSuccess).toHaveBeenCalledWith(
      "Loading Summaries retrieved successfully.",
      expect.objectContaining({
        summaries: expect.any(Array),
        pagination: expect.any(Object),
        summary: expect.any(Object),
      }),
    );
  });

  it("passes query parameters to the service", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/loading-summaries?page=2&limit=5&status=DRAFT",
    );

    await getLoadingSummaries(request);

    expect(getLoadingSummariesService).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 2,
        limit: 5,
        status: "DRAFT",
      }),
    );
  });

  it("rejects invalid query parameters", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/loading-summaries?page=invalid",
    );

    const response = await getLoadingSummaries(request);

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
    expect(getLoadingSummariesService).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated requests", async () => {
    requireAuth.mockRejectedValueOnce(
      createError("Unauthorized"),
    );

    const request = createRequest(
      "http://localhost:3000/api/v1/loading-summaries",
    );

    const response = await getLoadingSummaries(request);

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
    expect(getLoadingSummariesService).not.toHaveBeenCalled();
  });

  it("handles service errors", async () => {
    getLoadingSummariesService.mockRejectedValueOnce(
      createError("Database error"),
    );

    const request = createRequest(
      "http://localhost:3000/api/v1/loading-summaries",
    );

    const response = await getLoadingSummaries(request);

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
  });
});

// ============================================
// CREATE LOADING SUMMARY
// ============================================

describe("POST /api/v1/loading-summaries", () => {
  it("creates a Loading Summary successfully", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/loading-summaries",
      "POST",
      createInput,
    );

    const response = await createLoadingSummary(request);

    expect(response.status).toBe(201);

    expect(createLoadingSummaryService).toHaveBeenCalledWith(
      expect.objectContaining({
        salesRepId,
        items: expect.any(Array),
      }),
      user.id,
    );

    expect(apiSuccess).toHaveBeenCalledWith(
      "Loading Summary created successfully.",
      summaryResult,
      201,
    );
  });

  it("rejects invalid Loading Summary data", async () => {
    const invalidInput = {
      ...createInput,
      salesRepId: "invalid-id",
    };

    const request = createRequest(
      "http://localhost:3000/api/v1/loading-summaries",
      "POST",
      invalidInput,
    );

    const response = await createLoadingSummary(request);

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
    expect(createLoadingSummaryService).not.toHaveBeenCalled();
  });

  it("rejects Loading Summary without items", async () => {
    const invalidInput = {
      ...createInput,
      items: [],
    };

    const request = createRequest(
      "http://localhost:3000/api/v1/loading-summaries",
      "POST",
      invalidInput,
    );

    const response = await createLoadingSummary(request);

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
    expect(createLoadingSummaryService).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated requests", async () => {
    requireAuth.mockRejectedValueOnce(
      createError("Unauthorized"),
    );

    const request = createRequest(
      "http://localhost:3000/api/v1/loading-summaries",
      "POST",
      createInput,
    );

    await createLoadingSummary(request);

    expect(handleApiError).toHaveBeenCalled();
    expect(createLoadingSummaryService).not.toHaveBeenCalled();
  });

  it("handles Loading Summary creation errors", async () => {
    createLoadingSummaryService.mockRejectedValueOnce(
      createError("Sales representative not found or inactive."),
    );

    const request = createRequest(
      "http://localhost:3000/api/v1/loading-summaries",
      "POST",
      createInput,
    );

    const response = await createLoadingSummary(request);

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
  });
});

// ============================================
// GET LOADING SUMMARY OPTIONS
// ============================================

describe("GET /api/v1/loading-summaries/options", () => {
  it("returns Loading Summary options successfully", async () => {
    const response = await getLoadingSummaryOptions();

    expect(response.status).toBe(200);

    expect(getLoadingSummaryOptionsService).toHaveBeenCalled();

    expect(apiSuccess).toHaveBeenCalledWith(
      "Loading Summary options retrieved successfully.",
      summaryOptions,
    );
  });

  it("rejects unauthenticated requests", async () => {
    requireAuth.mockRejectedValueOnce(
      createError("Unauthorized"),
    );

    const response = await getLoadingSummaryOptions();

    expect(handleApiError).toHaveBeenCalled();
    expect(getLoadingSummaryOptionsService).not.toHaveBeenCalled();
  });

  it("handles options service errors", async () => {
    getLoadingSummaryOptionsService.mockRejectedValueOnce(
      createError("Options loading failed."),
    );

    const response = await getLoadingSummaryOptions();

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
  });
});

// ============================================
// GET LOADING SUMMARY BY ID
// ============================================

describe("GET /api/v1/loading-summaries/:id", () => {
  it("returns Loading Summary details successfully", async () => {
    const response = await getLoadingSummaryById(
      createRequest(
        `http://localhost:3000/api/v1/loading-summaries/${summaryId}`,
      ),
      createRouteContext(summaryId),
    );

    expect(response.status).toBe(200);

    expect(getLoadingSummaryByIdService).toHaveBeenCalledWith(
      summaryId,
    );

    expect(apiSuccess).toHaveBeenCalledWith(
      "Loading Summary retrieved successfully.",
      summaryResult,
    );
  });

  it("rejects invalid Loading Summary ID", async () => {
    const response = await getLoadingSummaryById(
      createRequest(
        "http://localhost:3000/api/v1/loading-summaries/invalid-id",
      ),
      createRouteContext("invalid-id"),
    );

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
    expect(getLoadingSummaryByIdService).not.toHaveBeenCalled();
  });

  it("handles Loading Summary not found", async () => {
    getLoadingSummaryByIdService.mockRejectedValueOnce(
      createError("Loading Summary not found."),
    );

    const response = await getLoadingSummaryById(
      createRequest(
        `http://localhost:3000/api/v1/loading-summaries/${summaryId}`,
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

    const response = await getLoadingSummaryById(
      createRequest(
        `http://localhost:3000/api/v1/loading-summaries/${summaryId}`,
      ),
      createRouteContext(summaryId),
    );

    expect(handleApiError).toHaveBeenCalled();
    expect(getLoadingSummaryByIdService).not.toHaveBeenCalled();
  });
});

// ============================================
// UPDATE LOADING SUMMARY
// ============================================

describe("PATCH /api/v1/loading-summaries/:id", () => {
  it("updates a draft Loading Summary successfully", async () => {
    const updateInput = {
      remarks: "Updated Loading Summary",
    };

    const request = createRequest(
      `http://localhost:3000/api/v1/loading-summaries/${summaryId}`,
      "PATCH",
      updateInput,
    );

    const response = await updateLoadingSummary(
      request,
      createRouteContext(summaryId),
    );

    expect(response.status).toBe(200);

    expect(updateLoadingSummaryService).toHaveBeenCalledWith(
      summaryId,
      expect.objectContaining({
        remarks: "Updated Loading Summary",
      }),
    );

    expect(apiSuccess).toHaveBeenCalledWith(
      "Loading Summary updated successfully.",
      expect.objectContaining({
        remarks: "Updated Loading Summary",
      }),
    );
  });

  it("rejects invalid Loading Summary ID", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/loading-summaries/invalid-id",
      "PATCH",
      {
        remarks: "Updated",
      },
    );

    const response = await updateLoadingSummary(
      request,
      createRouteContext("invalid-id"),
    );

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
    expect(updateLoadingSummaryService).not.toHaveBeenCalled();
  });

  it("rejects invalid update data", async () => {
    const request = createRequest(
      `http://localhost:3000/api/v1/loading-summaries/${summaryId}`,
      "PATCH",
      {
        salesRepId: "invalid-id",
      },
    );

    const response = await updateLoadingSummary(
      request,
      createRouteContext(summaryId),
    );

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
    expect(updateLoadingSummaryService).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated requests", async () => {
    requireAuth.mockRejectedValueOnce(
      createError("Unauthorized"),
    );

    const request = createRequest(
      `http://localhost:3000/api/v1/loading-summaries/${summaryId}`,
      "PATCH",
      {
        remarks: "Updated",
      },
    );

    const response = await updateLoadingSummary(
      request,
      createRouteContext(summaryId),
    );

    expect(handleApiError).toHaveBeenCalled();
    expect(updateLoadingSummaryService).not.toHaveBeenCalled();
  });

  it("handles posted Loading Summary update rejection", async () => {
    updateLoadingSummaryService.mockRejectedValueOnce(
      createError("Only draft Loading Summaries can be updated."),
    );

    const request = createRequest(
      `http://localhost:3000/api/v1/loading-summaries/${summaryId}`,
      "PATCH",
      {
        remarks: "Updated",
      },
    );

    const response = await updateLoadingSummary(
      request,
      createRouteContext(summaryId),
    );

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
  });
});

// ============================================
// POST LOADING SUMMARY
// ============================================

describe("POST /api/v1/loading-summaries/:id/post", () => {
  it("posts a Loading Summary successfully", async () => {
    const request = createRequest(
      `http://localhost:3000/api/v1/loading-summaries/${summaryId}/post`,
      "POST",
    );

    const response = await postLoadingSummary(
      request,
      createRouteContext(summaryId),
    );

    const result = await response.json();

    expect(response.status).toBe(200);
    expect(result.success).toBe(true);

    expect(postLoadingSummaryService).toHaveBeenCalledWith(
      summaryId,
      user.id,
    );

    expect(apiSuccess).toHaveBeenCalledWith(
      "Loading Summary posted successfully.",
      expect.objectContaining({
        status: "POSTED",
      }),
    );
  });

  it("rejects invalid Loading Summary ID", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/loading-summaries/invalid-id/post",
      "POST",
    );

    const response = await postLoadingSummary(
      request,
      createRouteContext("invalid-id"),
    );

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
    expect(postLoadingSummaryService).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated requests", async () => {
    requireAuth.mockRejectedValueOnce(
      createError("Unauthorized"),
    );

    const request = createRequest(
      `http://localhost:3000/api/v1/loading-summaries/${summaryId}/post`,
      "POST",
    );

    const response = await postLoadingSummary(
      request,
      createRouteContext(summaryId),
    );

    expect(handleApiError).toHaveBeenCalled();
    expect(postLoadingSummaryService).not.toHaveBeenCalled();
  });

  it("handles already posted Loading Summary", async () => {
    postLoadingSummaryService.mockRejectedValueOnce(
      createError("Only draft Loading Summaries can be posted."),
    );

    const request = createRequest(
      `http://localhost:3000/api/v1/loading-summaries/${summaryId}/post`,
      "POST",
    );

    const response = await postLoadingSummary(
      request,
      createRouteContext(summaryId),
    );

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
  });
});
