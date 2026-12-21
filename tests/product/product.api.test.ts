import { vi } from "vitest";

vi.mock("next/server", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("next/server")>();

  return {
    ...actual,
    connection: vi.fn().mockResolvedValue(undefined),
  };
});


import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it} from "vitest";

// ============================================
// VALID UUID CONSTANTS
// ============================================

const VALID_PRODUCT_ID = "550e8400-e29b-41d4-a716-446655440000";
const VALID_CATEGORY_ID = "550e8400-e29b-41d4-a716-446655440001";
const VALID_UNIT_ID = "550e8400-e29b-41d4-a716-446655440002";
const VALID_CASE_ID = "550e8400-e29b-41d4-a716-446655440003";
const VALID_USER_ID = "550e8400-e29b-41d4-a716-446655440004";

// ============================================
// MOCKS
// ============================================

const {
  requireAuthMock,
  apiSuccessMock,
  handleApiErrorMock,
  createProductServiceMock,
  getProductsServiceMock,
  getProductSummaryServiceMock,
  getProductOptionsServiceMock,
  getProductByIdServiceMock,
  updateProductServiceMock,
  deleteProductServiceMock,
} = vi.hoisted(() => ({
  requireAuthMock: vi.fn(),

  apiSuccessMock: vi.fn(),
  handleApiErrorMock: vi.fn(),

  createProductServiceMock: vi.fn(),
  getProductsServiceMock: vi.fn(),
  getProductSummaryServiceMock: vi.fn(),
  getProductOptionsServiceMock: vi.fn(),
  getProductByIdServiceMock: vi.fn(),
  updateProductServiceMock: vi.fn(),
  deleteProductServiceMock: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  requireAuth: requireAuthMock,
}));

vi.mock("@/lib/errors/api-handler", () => ({
  apiSuccess: apiSuccessMock,
  handleApiError: handleApiErrorMock,
}));

vi.mock("@/modules/products/product.service", () => ({
  createProductService: createProductServiceMock,
  getProductsService: getProductsServiceMock,
  getProductSummaryService: getProductSummaryServiceMock,
  getProductOptionsService: getProductOptionsServiceMock,
  getProductByIdService: getProductByIdServiceMock,
  updateProductService: updateProductServiceMock,
  deleteProductService: deleteProductServiceMock,
}));

// ============================================
// ROUTE IMPORTS
// ============================================

import {
  GET as getProducts,
  POST as createProduct,
} from "@/app/api/v1/products/route";

import {
  GET as getProductOptions,
} from "@/app/api/v1/products/options/route";

import {
  GET as getProductById,
  PATCH as updateProduct,
  DELETE as deleteProduct,
} from "@/app/api/v1/products/[id]/route";

// ============================================
// TEST DATA
// ============================================

const mockUser = {
  id: VALID_USER_ID,
};

const mockProduct = {
  id: VALID_PRODUCT_ID,
  productName: "Maliban Biscuit",
  sku: "MAL-001",
  categoryId: VALID_CATEGORY_ID,
  baseUnitId: VALID_UNIT_ID,
  caseId: VALID_CASE_ID,
  sellingPrice: "150",
  isActive: true,
};

const mockProductList = {
  products: [mockProduct],
  total: 1,
  page: 1,
  limit: 10,
  totalPages: 1,
};

const mockSummary = {
  totalProducts: 1,
  activeProducts: 1,
  inactiveProducts: 0,
  totalCategories: 1,
  activeCategories: 1,
  lowStock: 0,
};

const mockOptions = {
  categories: [],
  units: [],
  cases: [],
};

function createRequest(
  url: string,
  method = "GET",
  body?: unknown,
) {
  return new NextRequest(url, {
    method,
    ...(body !== undefined && {
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }),
  });
}

function createRouteContext(id: string) {
  return {
    params: Promise.resolve({ id }),
  };
}

const PRODUCTS_URL = "http://localhost:3000/api/v1/products";

function productUrl(id: string) {
  return `${PRODUCTS_URL}/${id}`;
}

// ============================================
// SETUP
// ============================================

beforeEach(() => {
  vi.clearAllMocks();

  requireAuthMock.mockResolvedValue(mockUser);

  apiSuccessMock.mockImplementation(
    (message, data, status = 200) => {
      return Response.json(
        {
          success: true,
          message,
          data,
        },
        { status },
      );
    },
  );

  handleApiErrorMock.mockImplementation((error) => {
    return Response.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Something went wrong.",
      },
      { status: 400 },
    );
  });
});

// ============================================
// GET PRODUCTS
// ============================================

describe("GET /api/v1/products", () => {
  it("should retrieve products successfully", async () => {
    getProductsServiceMock.mockResolvedValue(mockProductList);
    getProductSummaryServiceMock.mockResolvedValue(mockSummary);

    const request = createRequest(PRODUCTS_URL);

    const response = await getProducts(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(requireAuthMock).toHaveBeenCalledOnce();
    expect(getProductsServiceMock).toHaveBeenCalledOnce();
    expect(getProductSummaryServiceMock).toHaveBeenCalledOnce();

    expect(body.success).toBe(true);
    expect(body.message).toBe("Products retrieved successfully.");

    expect(body.data).toMatchObject({
      ...mockProductList,
      summary: mockSummary,
    });
  });

  it("should pass query parameters to product service", async () => {
    getProductsServiceMock.mockResolvedValue(mockProductList);
    getProductSummaryServiceMock.mockResolvedValue(mockSummary);

    const request = createRequest(
      `${PRODUCTS_URL}?page=2&limit=5&search=biscuit`,
    );

    await getProducts(request);

    expect(getProductsServiceMock).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 2,
        limit: 5,
        search: "biscuit",
      }),
    );
  });

  it("should handle authentication errors", async () => {
    const error = new Error("Unauthorized");

    requireAuthMock.mockRejectedValue(error);

    const request = createRequest(PRODUCTS_URL);
    const response = await getProducts(request);

    expect(response.status).toBe(400);
    expect(handleApiErrorMock).toHaveBeenCalledWith(error);
    expect(getProductsServiceMock).not.toHaveBeenCalled();
  });

  it("should handle invalid query parameters", async () => {
    const request = createRequest(
      `${PRODUCTS_URL}?page=invalid`,
    );

    const response = await getProducts(request);

    expect(handleApiErrorMock).toHaveBeenCalledOnce();
    expect(getProductsServiceMock).not.toHaveBeenCalled();
    expect(response.status).toBe(400);
  });

  it("should handle product service errors", async () => {
    const error = new Error("Database error");

    getProductsServiceMock.mockRejectedValue(error);

    const request = createRequest(PRODUCTS_URL);
    const response = await getProducts(request);

    expect(handleApiErrorMock).toHaveBeenCalledWith(error);
    expect(response.status).toBe(400);
  });

  it("should handle summary service errors", async () => {
    const error = new Error("Summary error");

    getProductsServiceMock.mockResolvedValue(mockProductList);
    getProductSummaryServiceMock.mockRejectedValue(error);

    const request = createRequest(PRODUCTS_URL);
    const response = await getProducts(request);

    expect(handleApiErrorMock).toHaveBeenCalledWith(error);
    expect(response.status).toBe(400);
  });
});

// ============================================
// CREATE PRODUCT
// ============================================

describe("POST /api/v1/products", () => {
  const validProductInput = {
    productName: "Maliban Biscuit",
    sku: "MAL-001",
    categoryId: VALID_CATEGORY_ID,
    baseUnitId: VALID_UNIT_ID,
    caseId: VALID_CASE_ID,
    unitsPerCase: 24,
    minimumStock: 10,
    sellingPrice: 150,
  };

  it("should create product successfully", async () => {
    createProductServiceMock.mockResolvedValue(mockProduct);

    const request = createRequest(
      PRODUCTS_URL,
      "POST",
      validProductInput,
    );

    const response = await createProduct(request);
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(requireAuthMock).toHaveBeenCalledOnce();

    expect(createProductServiceMock).toHaveBeenCalledWith(
      expect.objectContaining(validProductInput),
      mockUser.id,
    );

    expect(body.success).toBe(true);
    expect(body.message).toBe("Product created successfully.");
    expect(body.data).toEqual(mockProduct);
  });

  it("should return validation error for invalid product data", async () => {
    const invalidInput = {
      productName: "",
      sku: "",
    };

    const request = createRequest(
      PRODUCTS_URL,
      "POST",
      invalidInput,
    );

    const response = await createProduct(request);

    expect(response.status).toBe(400);
    expect(handleApiErrorMock).toHaveBeenCalledOnce();
    expect(createProductServiceMock).not.toHaveBeenCalled();
  });

  it("should handle authentication errors", async () => {
    const error = new Error("Unauthorized");

    requireAuthMock.mockRejectedValue(error);

    const request = createRequest(
      PRODUCTS_URL,
      "POST",
      validProductInput,
    );

    const response = await createProduct(request);

    expect(handleApiErrorMock).toHaveBeenCalledWith(error);
    expect(createProductServiceMock).not.toHaveBeenCalled();
    expect(response.status).toBe(400);
  });

  it("should handle service errors", async () => {
    const error = new Error("SKU already exists");

    createProductServiceMock.mockRejectedValue(error);

    const request = createRequest(
      PRODUCTS_URL,
      "POST",
      validProductInput,
    );

    const response = await createProduct(request);

    expect(handleApiErrorMock).toHaveBeenCalledWith(error);
    expect(response.status).toBe(400);
  });

  it("should handle invalid JSON body", async () => {
    const request = new NextRequest(PRODUCTS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: "{invalid-json",
    });

    const response = await createProduct(request);

    expect(response.status).toBe(400);
    expect(handleApiErrorMock).toHaveBeenCalledOnce();
    expect(createProductServiceMock).not.toHaveBeenCalled();
  });
});

// ============================================
// GET PRODUCT OPTIONS
// ============================================

describe("GET /api/v1/products/options", () => {
  it("should retrieve product options successfully", async () => {
    getProductOptionsServiceMock.mockResolvedValue(mockOptions);

    const response = await getProductOptions();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(requireAuthMock).toHaveBeenCalledOnce();
    expect(getProductOptionsServiceMock).toHaveBeenCalledOnce();

    expect(body.success).toBe(true);

    expect(body.message).toBe(
      "Product options retrieved successfully.",
    );

    expect(body.data).toEqual(mockOptions);
  });

  it("should handle authentication errors", async () => {
    const error = new Error("Unauthorized");

    requireAuthMock.mockRejectedValue(error);

    const response = await getProductOptions();

    expect(handleApiErrorMock).toHaveBeenCalledWith(error);
    expect(getProductOptionsServiceMock).not.toHaveBeenCalled();
    expect(response.status).toBe(400);
  });

  it("should handle options service errors", async () => {
    const error = new Error("Options service failed");

    getProductOptionsServiceMock.mockRejectedValue(error);

    const response = await getProductOptions();

    expect(handleApiErrorMock).toHaveBeenCalledWith(error);
    expect(response.status).toBe(400);
  });
});

// ============================================
// GET PRODUCT BY ID
// ============================================

describe("GET /api/v1/products/[id]", () => {
  it("should retrieve product successfully", async () => {
    getProductByIdServiceMock.mockResolvedValue(mockProduct);

    const request = createRequest(productUrl(VALID_PRODUCT_ID));

    const response = await getProductById(
      request,
      createRouteContext(VALID_PRODUCT_ID),
    );

    const body = await response.json();

    expect(response.status).toBe(200);
    expect(requireAuthMock).toHaveBeenCalledOnce();

    expect(getProductByIdServiceMock).toHaveBeenCalledWith(
      VALID_PRODUCT_ID,
    );

    expect(body.success).toBe(true);
    expect(body.message).toBe("Product retrieved successfully.");
    expect(body.data).toEqual(mockProduct);
  });

  it("should reject invalid product ID", async () => {
    const invalidId = "invalid-id";

    const request = createRequest(productUrl(invalidId));

    const response = await getProductById(
      request,
      createRouteContext(invalidId),
    );

    expect(response.status).toBe(400);
    expect(handleApiErrorMock).toHaveBeenCalledOnce();
    expect(getProductByIdServiceMock).not.toHaveBeenCalled();
  });

  it("should handle authentication errors", async () => {
    const error = new Error("Unauthorized");

    requireAuthMock.mockRejectedValue(error);

    const request = createRequest(productUrl(VALID_PRODUCT_ID));

    const response = await getProductById(
      request,
      createRouteContext(VALID_PRODUCT_ID),
    );

    expect(handleApiErrorMock).toHaveBeenCalledWith(error);
    expect(getProductByIdServiceMock).not.toHaveBeenCalled();
    expect(response.status).toBe(400);
  });

  it("should handle service errors", async () => {
    const error = new Error("Product not found");

    getProductByIdServiceMock.mockRejectedValue(error);

    const request = createRequest(productUrl(VALID_PRODUCT_ID));

    const response = await getProductById(
      request,
      createRouteContext(VALID_PRODUCT_ID),
    );

    expect(handleApiErrorMock).toHaveBeenCalledWith(error);
    expect(response.status).toBe(400);
  });
});

// ============================================
// UPDATE PRODUCT
// ============================================

describe("PATCH /api/v1/products/[id]", () => {
  const updateInput = {
    productName: "Updated Biscuit",
    sellingPrice: 175,
  };

  it("should update product successfully", async () => {
    updateProductServiceMock.mockResolvedValue({
      ...mockProduct,
      ...updateInput,
    });

    const request = createRequest(
      productUrl(VALID_PRODUCT_ID),
      "PATCH",
      updateInput,
    );

    const response = await updateProduct(
      request,
      createRouteContext(VALID_PRODUCT_ID),
    );

    const body = await response.json();

    expect(response.status).toBe(200);
    expect(requireAuthMock).toHaveBeenCalledOnce();

    expect(updateProductServiceMock).toHaveBeenCalledWith(
      VALID_PRODUCT_ID,
      expect.objectContaining(updateInput),
    );

    expect(body.success).toBe(true);
    expect(body.message).toBe("Product updated successfully.");
  });

  it("should reject invalid product ID", async () => {
    const invalidId = "invalid-id";

    const request = createRequest(
      productUrl(invalidId),
      "PATCH",
      updateInput,
    );

    const response = await updateProduct(
      request,
      createRouteContext(invalidId),
    );

    expect(response.status).toBe(400);
    expect(updateProductServiceMock).not.toHaveBeenCalled();
  });

  it("should reject invalid update data", async () => {
    const request = createRequest(
      productUrl(VALID_PRODUCT_ID),
      "PATCH",
      {
        productName: "",
      },
    );

    const response = await updateProduct(
      request,
      createRouteContext(VALID_PRODUCT_ID),
    );

    expect(response.status).toBe(400);
    expect(handleApiErrorMock).toHaveBeenCalledOnce();
    expect(updateProductServiceMock).not.toHaveBeenCalled();
  });

  it("should handle authentication errors", async () => {
    const error = new Error("Unauthorized");

    requireAuthMock.mockRejectedValue(error);

    const request = createRequest(
      productUrl(VALID_PRODUCT_ID),
      "PATCH",
      updateInput,
    );

    const response = await updateProduct(
      request,
      createRouteContext(VALID_PRODUCT_ID),
    );

    expect(handleApiErrorMock).toHaveBeenCalledWith(error);
    expect(updateProductServiceMock).not.toHaveBeenCalled();
    expect(response.status).toBe(400);
  });

  it("should handle service errors", async () => {
    const error = new Error("Product update failed");

    updateProductServiceMock.mockRejectedValue(error);

    const request = createRequest(
      productUrl(VALID_PRODUCT_ID),
      "PATCH",
      updateInput,
    );

    const response = await updateProduct(
      request,
      createRouteContext(VALID_PRODUCT_ID),
    );

    expect(handleApiErrorMock).toHaveBeenCalledWith(error);
    expect(response.status).toBe(400);
  });
});

// ============================================
// DELETE PRODUCT
// ============================================

describe("DELETE /api/v1/products/[id]", () => {
  it("should deactivate product successfully", async () => {
    const deletedProduct = {
      id: VALID_PRODUCT_ID,
      isActive: false,
    };

    deleteProductServiceMock.mockResolvedValue(deletedProduct);

    const request = createRequest(
      productUrl(VALID_PRODUCT_ID),
      "DELETE",
    );

    const response = await deleteProduct(
      request,
      createRouteContext(VALID_PRODUCT_ID),
    );

    const body = await response.json();

    expect(response.status).toBe(200);
    expect(requireAuthMock).toHaveBeenCalledOnce();

    expect(deleteProductServiceMock).toHaveBeenCalledWith(
      VALID_PRODUCT_ID,
    );

    expect(body.success).toBe(true);

    expect(body.message).toBe(
      "Product deactivated successfully.",
    );

    expect(body.data).toEqual(deletedProduct);
  });

  it("should reject invalid product ID", async () => {
    const invalidId = "invalid-id";

    const request = createRequest(
      productUrl(invalidId),
      "DELETE",
    );

    const response = await deleteProduct(
      request,
      createRouteContext(invalidId),
    );

    expect(response.status).toBe(400);
    expect(deleteProductServiceMock).not.toHaveBeenCalled();
  });

  it("should handle authentication errors", async () => {
    const error = new Error("Unauthorized");

    requireAuthMock.mockRejectedValue(error);

    const request = createRequest(
      productUrl(VALID_PRODUCT_ID),
      "DELETE",
    );

    const response = await deleteProduct(
      request,
      createRouteContext(VALID_PRODUCT_ID),
    );

    expect(handleApiErrorMock).toHaveBeenCalledWith(error);
    expect(deleteProductServiceMock).not.toHaveBeenCalled();
    expect(response.status).toBe(400);
  });

  it("should handle service errors", async () => {
    const error = new Error("Delete failed");

    deleteProductServiceMock.mockRejectedValue(error);

    const request = createRequest(
      productUrl(VALID_PRODUCT_ID),
      "DELETE",
    );

    const response = await deleteProduct(
      request,
      createRouteContext(VALID_PRODUCT_ID),
    );

    expect(handleApiErrorMock).toHaveBeenCalledWith(error);
    expect(response.status).toBe(400);
  });
});
