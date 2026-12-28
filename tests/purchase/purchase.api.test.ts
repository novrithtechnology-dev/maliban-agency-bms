
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const {
  requireAuth,
  apiSuccess,
  handleApiError,
  createPurchaseService,
  getPurchasesService,
  getPurchaseSummaryService,
  getPurchaseOptionsService,
  getPurchaseByIdService,
  updatePurchaseService,
  postPurchaseService,
} = vi.hoisted(() => ({
  requireAuth: vi.fn(),
  apiSuccess: vi.fn(),
  handleApiError: vi.fn(),

  createPurchaseService: vi.fn(),
  getPurchasesService: vi.fn(),
  getPurchaseSummaryService: vi.fn(),
  getPurchaseOptionsService: vi.fn(),
  getPurchaseByIdService: vi.fn(),
  updatePurchaseService: vi.fn(),
  postPurchaseService: vi.fn(),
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

vi.mock("@/modules/purchases/purchase.service", () => ({
  createPurchaseService,
  getPurchasesService,
  getPurchaseSummaryService,
  getPurchaseOptionsService,
  getPurchaseByIdService,
  updatePurchaseService,
  postPurchaseService,
}));

import {
  GET as getPurchases,
  POST as createPurchase,
} from "@/app/api/v1/purchases/route";

import {
  GET as getPurchaseOptions,
} from "@/app/api/v1/purchases/options/route";

import {
  GET as getPurchaseById,
  PATCH as updatePurchase,
} from "@/app/api/v1/purchases/[id]/route";

import {
  POST as postPurchase,
} from "@/app/api/v1/purchases/[id]/post/route";

// ============================================
// TEST DATA
// ============================================

const user = {
  id: "550e8400-e29b-41d4-a716-446655440010",
};

const supplierId = "550e8400-e29b-41d4-a716-446655440001";
const productId = "550e8400-e29b-41d4-a716-446655440002";
const purchaseId = "550e8400-e29b-41d4-a716-446655440003";

const createInput = {
  supplierId,
  supplierInvoiceNo: "INV-001",
  purchaseDate: "2026-12-23",
  discount: 0,
  taxAmount: 0,
  notes: "Test purchase",
  items: [
    {
      productId,
      caseQuantity: 2,
      additionalQuantity: 5,
      unitCost: 100,
      sellingPrice: 150,
      discount: 0,
    },
  ],
};

const purchaseResult = {
  id: purchaseId,
  purchaseNumber: "PUR-00001",
  supplierId,
  status: "DRAFT",
  totalAmount: "25000",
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

  getPurchasesService.mockResolvedValue({
    data: [],
    pagination: {
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 0,
    },
  });

  getPurchaseSummaryService.mockResolvedValue({
    totalPurchases: 0,
    totalSuppliers: 0,
    totalCases: "0",
    totalUnits: "0",
    totalPurchaseValue: "0",
    draftPurchases: 0,
    postedPurchases: 0,
  });

  getPurchaseOptionsService.mockResolvedValue({
    suppliers: [],
    products: [],
  });

  getPurchaseByIdService.mockResolvedValue(purchaseResult);

  createPurchaseService.mockResolvedValue(purchaseResult);

  updatePurchaseService.mockResolvedValue({
    ...purchaseResult,
    notes: "Updated purchase",
  });
  postPurchaseService.mockResolvedValue({
  ...purchaseResult,
  status: "POSTED",
});
});

// ============================================
// GET PURCHASES
// ============================================

describe("GET /api/v1/purchases", () => {
  // it("returns purchases with summary", async () => {
  //   const request = createRequest(
  //     "http://localhost:3000/api/v1/purchases",
  //   );

  //   const response = await getPurchases(request);
  //   const result = await response.json();

  //   expect(response.status).toBe(200);
  //   expect(result.success).toBe(true);

  //   expect(getPurchasesService).toHaveBeenCalled();
  //   expect(getPurchaseSummaryService).toHaveBeenCalled();

  //   expect(apiSuccess).toHaveBeenCalledWith(
  //     "Purchases retrieved successfully.",
  //     expect.objectContaining({
  //       summary: expect.any(Object),
  //     }),
  //   );
  // });

  it("returns purchases without summary", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/purchases",
    );

    const response = await getPurchases(request);
    const result = await response.json();

    expect(response.status).toBe(200);
    expect(result.success).toBe(true);

    expect(getPurchasesService).toHaveBeenCalled();

    // Summary is fetched through the separate summary endpoint.
    expect(getPurchaseSummaryService).not.toHaveBeenCalled();

    expect(apiSuccess).toHaveBeenCalledWith(
      "Purchases retrieved successfully.",
      expect.objectContaining({
        data: expect.any(Array),
        pagination: expect.any(Object),
      }),
    );
  });

  it("passes query parameters to the service", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/purchases?page=2&limit=5&status=DRAFT",
    );

    await getPurchases(request);

    expect(getPurchasesService).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 2,
        limit: 5,
        status: "DRAFT",
      }),
    );
  });

  it("rejects invalid query parameters", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/purchases?page=invalid",
    );

    const response = await getPurchases(request);

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
    expect(getPurchasesService).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated requests", async () => {
    requireAuth.mockRejectedValueOnce(
      createError("Unauthorized"),
    );

    const request = createRequest(
      "http://localhost:3000/api/v1/purchases",
    );

    const response = await getPurchases(request);

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
    expect(getPurchasesService).not.toHaveBeenCalled();
  });

  it("handles service errors", async () => {
    getPurchasesService.mockRejectedValueOnce(
      createError("Database error"),
    );

    const request = createRequest(
      "http://localhost:3000/api/v1/purchases",
    );

    const response = await getPurchases(request);

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
  });
});

// ============================================
// CREATE PURCHASE
// ============================================

describe("POST /api/v1/purchases", () => {
  it("creates a purchase successfully", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/purchases",
      "POST",
      createInput,
    );

    const response = await createPurchase(request);

    expect(response.status).toBe(201);

    expect(createPurchaseService).toHaveBeenCalledWith(
      expect.objectContaining({
        supplierId,
        items: expect.any(Array),
      }),
      user.id,
    );

    expect(apiSuccess).toHaveBeenCalledWith(
      "Purchase created successfully.",
      purchaseResult,
      201,
    );
  });

  it("rejects invalid purchase data", async () => {
    const invalidInput = {
      ...createInput,
      supplierId: "invalid-id",
    };

    const request = createRequest(
      "http://localhost:3000/api/v1/purchases",
      "POST",
      invalidInput,
    );

    const response = await createPurchase(request);

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
    expect(createPurchaseService).not.toHaveBeenCalled();
  });

  it("rejects purchase without items", async () => {
    const invalidInput = {
      ...createInput,
      items: [],
    };

    const request = createRequest(
      "http://localhost:3000/api/v1/purchases",
      "POST",
      invalidInput,
    );

    const response = await createPurchase(request);

    expect(response.status).toBe(400);
    expect(createPurchaseService).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated requests", async () => {
    requireAuth.mockRejectedValueOnce(
      createError("Unauthorized"),
    );

    const request = createRequest(
      "http://localhost:3000/api/v1/purchases",
      "POST",
      createInput,
    );

    await createPurchase(request);

    expect(handleApiError).toHaveBeenCalled();
    expect(createPurchaseService).not.toHaveBeenCalled();
  });

  it("handles purchase creation errors", async () => {
    createPurchaseService.mockRejectedValueOnce(
      createError("Supplier not found or inactive."),
    );

    const request = createRequest(
      "http://localhost:3000/api/v1/purchases",
      "POST",
      createInput,
    );

    const response = await createPurchase(request);

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
  });
});

// ============================================
// GET PURCHASE OPTIONS
// ============================================

describe("GET /api/v1/purchases/options", () => {
  it("returns purchase options successfully", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/purchases/options",
    );

    const response = await getPurchaseOptions();

    expect(response.status).toBe(200);
    expect(getPurchaseOptionsService).toHaveBeenCalled();

    expect(apiSuccess).toHaveBeenCalledWith(
      "Purchase options retrieved successfully.",
      expect.any(Object),
    );
  });

  it("rejects unauthenticated requests", async () => {
    requireAuth.mockRejectedValueOnce(
      createError("Unauthorized"),
    );

    const response = await getPurchaseOptions();

    expect(handleApiError).toHaveBeenCalled();
    expect(getPurchaseOptionsService).not.toHaveBeenCalled();
  });

  it("handles options service errors", async () => {
    getPurchaseOptionsService.mockRejectedValueOnce(
      createError("Options loading failed."),
    );

    const response = await getPurchaseOptions();

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
  });
});

// ============================================
// GET PURCHASE BY ID
// ============================================

describe("GET /api/v1/purchases/:id", () => {
  it("returns purchase details successfully", async () => {
    const response = await getPurchaseById(
      createRequest(
        `http://localhost:3000/api/v1/purchases/${purchaseId}`,
      ),
      createRouteContext(purchaseId),
    );

    expect(response.status).toBe(200);

    expect(getPurchaseByIdService).toHaveBeenCalledWith(
      purchaseId,
    );

    expect(apiSuccess).toHaveBeenCalledWith(
      "Purchase retrieved successfully.",
      purchaseResult,
    );
  });

  it("rejects invalid purchase ID", async () => {
    const response = await getPurchaseById(
      createRequest(
        "http://localhost:3000/api/v1/purchases/invalid-id",
      ),
      createRouteContext("invalid-id"),
    );

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
    expect(getPurchaseByIdService).not.toHaveBeenCalled();
  });

  it("handles purchase not found", async () => {
    getPurchaseByIdService.mockRejectedValueOnce(
      createError("Purchase not found."),
    );

    const response = await getPurchaseById(
      createRequest(
        `http://localhost:3000/api/v1/purchases/${purchaseId}`,
      ),
      createRouteContext(purchaseId),
    );

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
  });

  it("rejects unauthenticated requests", async () => {
    requireAuth.mockRejectedValueOnce(
      createError("Unauthorized"),
    );

    const response = await getPurchaseById(
      createRequest(
        `http://localhost:3000/api/v1/purchases/${purchaseId}`,
      ),
      createRouteContext(purchaseId),
    );

    expect(handleApiError).toHaveBeenCalled();
    expect(getPurchaseByIdService).not.toHaveBeenCalled();
  });
});

// ============================================
// UPDATE PURCHASE
// ============================================

describe("PATCH /api/v1/purchases/:id", () => {
  it("updates a draft purchase successfully", async () => {
    const updateInput = {
      notes: "Updated purchase",
    };

    const request = createRequest(
      `http://localhost:3000/api/v1/purchases/${purchaseId}`,
      "PATCH",
      updateInput,
    );

    const response = await updatePurchase(
      request,
      createRouteContext(purchaseId),
    );

    expect(response.status).toBe(200);

    expect(updatePurchaseService).toHaveBeenCalledWith(
      purchaseId,
      expect.objectContaining({
        notes: "Updated purchase",
      }),
    );

    expect(apiSuccess).toHaveBeenCalledWith(
      "Purchase updated successfully.",
      expect.objectContaining({
        notes: "Updated purchase",
      }),
    );
  });

  it("rejects invalid purchase ID", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/purchases/invalid-id",
      "PATCH",
      {
        notes: "Updated",
      },
    );

    const response = await updatePurchase(
      request,
      createRouteContext("invalid-id"),
    );

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
    expect(updatePurchaseService).not.toHaveBeenCalled();
  });

  it("rejects invalid update data", async () => {
    const request = createRequest(
      `http://localhost:3000/api/v1/purchases/${purchaseId}`,
      "PATCH",
      {
        discount: -100,
      },
    );

    const response = await updatePurchase(
      request,
      createRouteContext(purchaseId),
    );

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
    expect(updatePurchaseService).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated requests", async () => {
    requireAuth.mockRejectedValueOnce(
      createError("Unauthorized"),
    );

    const request = createRequest(
      `http://localhost:3000/api/v1/purchases/${purchaseId}`,
      "PATCH",
      {
        notes: "Updated",
      },
    );

    const response = await updatePurchase(
      request,
      createRouteContext(purchaseId),
    );

    expect(handleApiError).toHaveBeenCalled();
    expect(updatePurchaseService).not.toHaveBeenCalled();
  });

  it("handles posted purchase update rejection", async () => {
    updatePurchaseService.mockRejectedValueOnce(
      createError("Only draft purchases can be updated."),
    );

    const request = createRequest(
      `http://localhost:3000/api/v1/purchases/${purchaseId}`,
      "PATCH",
      {
        notes: "Updated",
      },
    );

    const response = await updatePurchase(
      request,
      createRouteContext(purchaseId),
    );

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
  });
});

describe("POST /api/v1/purchases/:id/post", () => {
  it("posts a purchase successfully", async () => {
    const request = createRequest(
      `http://localhost:3000/api/v1/purchases/${purchaseId}/post`,
      "POST",
    );

    const response = await postPurchase(
      request,
      createRouteContext(purchaseId),
    );

    const result = await response.json();

    expect(response.status).toBe(200);
    expect(result.success).toBe(true);

    expect(postPurchaseService).toHaveBeenCalledWith(
      purchaseId,
      user.id,
    );

    expect(apiSuccess).toHaveBeenCalledWith(
      "Purchase posted successfully.",
      expect.objectContaining({
        status: "POSTED",
      }),
    );
  });

  it("rejects invalid purchase ID", async () => {
    const request = createRequest(
      "http://localhost:3000/api/v1/purchases/invalid-id/post",
      "POST",
    );

    const response = await postPurchase(
      request,
      createRouteContext("invalid-id"),
    );

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
    expect(postPurchaseService).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated requests", async () => {
    requireAuth.mockRejectedValueOnce(
      createError("Unauthorized"),
    );

    const request = createRequest(
      `http://localhost:3000/api/v1/purchases/${purchaseId}/post`,
      "POST",
    );

    const response = await postPurchase(
      request,
      createRouteContext(purchaseId),
    );

    expect(handleApiError).toHaveBeenCalled();
    expect(postPurchaseService).not.toHaveBeenCalled();
  });

  it("handles already posted purchase", async () => {
    postPurchaseService.mockRejectedValueOnce(
      createError("Purchase is already posted."),
    );

    const request = createRequest(
      `http://localhost:3000/api/v1/purchases/${purchaseId}/post`,
      "POST",
    );

    const response = await postPurchase(
      request,
      createRouteContext(purchaseId),
    );

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
  });

  it("handles posting errors", async () => {
    postPurchaseService.mockRejectedValueOnce(
      createError("Inventory update failed."),
    );

    const request = createRequest(
      `http://localhost:3000/api/v1/purchases/${purchaseId}/post`,
      "POST",
    );

    const response = await postPurchase(
      request,
      createRouteContext(purchaseId),
    );

    expect(response.status).toBe(400);
    expect(handleApiError).toHaveBeenCalled();
  });
});
