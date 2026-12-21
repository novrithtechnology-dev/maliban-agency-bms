import { countCategories, countProducts, createProduct, findActiveCases, findActiveCategories, findActiveUnits, findAllInventories, findAllProducts, findCaseById, findCategoryById, findProductById, findProductBySku, findProductBySkuExceptId, findUnitById, softDeleteProduct, updateProduct } from "@/modules/products/product.repository";
import { createProductService, deleteProductService, getProductByIdService, getProductOptionsService, getProductsService, getProductSummaryService, updateProductService } from "@/modules/products/product.service";
import { beforeEach, describe, expect, it, vi } from "vitest";


vi.mock("@/modules/products/product.repository", () => ({
  createProduct: vi.fn(),
  findProductById: vi.fn(),
  findProductBySku: vi.fn(),
  findProductBySkuExceptId: vi.fn(),
  findAllProducts: vi.fn(),
  findActiveCategories: vi.fn(),
  findActiveUnits: vi.fn(),
  findActiveCases: vi.fn(),
  findCategoryById: vi.fn(),
  findUnitById: vi.fn(),
  findCaseById: vi.fn(),
  softDeleteProduct: vi.fn(),
  updateProduct: vi.fn(),
  countProducts: vi.fn(),
  countCategories: vi.fn(),
  findAllInventories: vi.fn(),
}));

const mockProduct = {
  id: "product-001",
  productName: "Maliban Biscuit",
  sku: "MAL-001",
  categoryId: "category-001",
  baseUnitId: "unit-001",
  caseId: "case-001",
  unitsPerCase: { toString: () => "24" },
  minimumStock: { toString: () => "10" },
  sellingPrice: { toString: () => "150.00" },
  isActive: true,
  createdById: "user-001",
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockCategory = {
  id: "category-001",
  categoryName: "Biscuits",
  isActive: true,
};

const mockUnit = {
  id: "unit-001",
  unitName: "Packet",
  unitCode: "PKT",
  isActive: true,
};

const mockCase = {
  id: "case-001",
  caseName: "Carton",
  caseCode: "CTN",
  isActive: true,
};

const createInput = {
  productName: "Maliban Biscuit",
  sku: "MAL-001",
  categoryId: "category-001",
  baseUnitId: "unit-001",
  caseId: "case-001",
  unitsPerCase: 24,
  minimumStock: 10,
  sellingPrice: 150,
};

const setupValidReferences = () => {
  vi.mocked(findCategoryById).mockResolvedValue(
    mockCategory as never,
  );

  vi.mocked(findUnitById).mockResolvedValue(
    mockUnit as never,
  );

  vi.mocked(findCaseById).mockResolvedValue(
    mockCase as never,
  );
};

beforeEach(() => {
  vi.resetAllMocks();
});

// ============================================
// CREATE PRODUCT
// ============================================

describe("createProductService", () => {
  it("should create a product successfully", async () => {
    setupValidReferences();

    vi.mocked(findProductBySku).mockResolvedValue(null as never);

    vi.mocked(createProduct).mockResolvedValue(
      mockProduct as never,
    );

    const result = await createProductService(
      createInput,
      "user-001",
    );

    expect(result).toEqual(mockProduct);
  });

  it("should reject when SKU already exists", async () => {
    vi.mocked(findProductBySku).mockResolvedValue(
      mockProduct as never,
    );

    await expect(
      createProductService(createInput, "user-001"),
    ).rejects.toThrow(
      "A product with this SKU already exists.",
    );

    expect(createProduct).not.toHaveBeenCalled();
  });

  it("should reject when category is unavailable", async () => {
    vi.mocked(findProductBySku).mockResolvedValue(null as never);

    vi.mocked(findCategoryById).mockResolvedValue(null as never);

    await expect(
      createProductService(createInput, "user-001"),
    ).rejects.toThrow(
      "Selected category is unavailable.",
    );

    expect(createProduct).not.toHaveBeenCalled();
  });

  it("should reject when category is inactive", async () => {
    vi.mocked(findProductBySku).mockResolvedValue(null as never);

    vi.mocked(findCategoryById).mockResolvedValue({
      ...mockCategory,
      isActive: false,
    } as never);

    await expect(
      createProductService(createInput, "user-001"),
    ).rejects.toThrow(
      "Selected category is unavailable.",
    );
  });

  it("should reject when base unit is unavailable", async () => {
    vi.mocked(findProductBySku).mockResolvedValue(null as never);

    vi.mocked(findCategoryById).mockResolvedValue(
      mockCategory as never,
    );

    vi.mocked(findUnitById).mockResolvedValue(null as never);

    await expect(
      createProductService(createInput, "user-001"),
    ).rejects.toThrow(
      "Selected base unit is unavailable.",
    );
  });

  it("should reject when base unit is inactive", async () => {
    vi.mocked(findProductBySku).mockResolvedValue(null as never);

    vi.mocked(findCategoryById).mockResolvedValue(
      mockCategory as never,
    );

    vi.mocked(findUnitById).mockResolvedValue({
      ...mockUnit,
      isActive: false,
    } as never);

    await expect(
      createProductService(createInput, "user-001"),
    ).rejects.toThrow(
      "Selected base unit is unavailable.",
    );
  });

  it("should reject when case is unavailable", async () => {
    vi.mocked(findProductBySku).mockResolvedValue(null as never);

    vi.mocked(findCategoryById).mockResolvedValue(
      mockCategory as never,
    );

    vi.mocked(findUnitById).mockResolvedValue(
      mockUnit as never,
    );

    vi.mocked(findCaseById).mockResolvedValue(null as never);

    await expect(
      createProductService(createInput, "user-001"),
    ).rejects.toThrow(
      "Selected case is unavailable.",
    );
  });

  it("should allow creating a product without optional category and case", async () => {
    vi.mocked(findProductBySku).mockResolvedValue(null as never);

    vi.mocked(findUnitById).mockResolvedValue(
      mockUnit as never,
    );

    vi.mocked(createProduct).mockResolvedValue(
      mockProduct as never,
    );

    const input = {
      ...createInput,
      categoryId: null,
      caseId: null,
    };

    const result = await createProductService(
      input,
      "user-001",
    );

    expect(result).toEqual(mockProduct);
  });
});

// ============================================
// GET PRODUCT LIST
// ============================================

describe("getProductsService", () => {
  const products = [
    {
      ...mockProduct,
      id: "product-001",
      productName: "Maliban Biscuit",
      sku: "MAL-001",
      isActive: true,
    },
    {
      ...mockProduct,
      id: "product-002",
      productName: "Munchee Biscuit",
      sku: "MUN-001",
      isActive: true,
    },
    {
      ...mockProduct,
      id: "product-003",
      productName: "Inactive Biscuit",
      sku: "INA-001",
      isActive: false,
    },
  ];

  beforeEach(() => {
    vi.mocked(findAllProducts).mockResolvedValue(
      products as never,
    );

    vi.mocked(findActiveCategories).mockResolvedValue(
      [mockCategory] as never,
    );

    vi.mocked(findActiveUnits).mockResolvedValue(
      [mockUnit] as never,
    );

    vi.mocked(findActiveCases).mockResolvedValue(
      [mockCase] as never,
    );
  });

  it("should return active products by default status", async () => {
    const result = await getProductsService({
      page: 1,
      limit: 10,
      status: "active",
    });

    expect(result.products).toHaveLength(2);
    expect(result.products.every((p) => p.isActive)).toBe(true);
  });

  it("should return only inactive products", async () => {
    const result = await getProductsService({
      page: 1,
      limit: 10,
      status: "inactive",
    });

    expect(result.products).toHaveLength(1);
    expect(result.products[0].isActive).toBe(false);
  });

  it("should return all products when status is all", async () => {
    const result = await getProductsService({
      page: 1,
      limit: 10,
      status: "all",
    });

    expect(result.products).toHaveLength(3);
  });

  it("should filter products by category", async () => {
    const result = await getProductsService({
      page: 1,
      limit: 10,
      status: "all",
      categoryId: "category-001",
    });

    expect(result.products).toHaveLength(3);
  });

  it("should search products by product name", async () => {
    const result = await getProductsService({
      page: 1,
      limit: 10,
      status: "all",
      search: "maliban",
    });

    expect(result.products).toHaveLength(1);
    expect(result.products[0].productName).toBe("Maliban Biscuit");
  });

  it("should search products by SKU", async () => {
    const result = await getProductsService({
      page: 1,
      limit: 10,
      status: "all",
      search: "MUN-001",
    });

    expect(result.products).toHaveLength(1);
    expect(result.products[0].sku).toBe("MUN-001");
  });

  it("should paginate product results", async () => {
    const result = await getProductsService({
      page: 1,
      limit: 2,
      status: "all",
    });

    expect(result.products).toHaveLength(2);
    expect(result.pagination).toEqual({
      page: 1,
      limit: 2,
      total: 3,
      totalPages: 2,
    });
  });

  it("should return the second page correctly", async () => {
    const result = await getProductsService({
      page: 2,
      limit: 2,
      status: "all",
    });

    expect(result.products).toHaveLength(1);
    expect(result.pagination.page).toBe(2);
  });

  it("should return an empty list when no products match", async () => {
    const result = await getProductsService({
      page: 1,
      limit: 10,
      status: "all",
      search: "not-found",
    });

    expect(result.products).toHaveLength(0);
    expect(result.pagination.total).toBe(0);
    expect(result.pagination.totalPages).toBe(0);
  });

  it("should map category, unit and case names", async () => {
    const result = await getProductsService({
      page: 1,
      limit: 10,
      status: "all",
    });

    expect(result.products[0]).toMatchObject({
      category: "Biscuits",
      baseUnit: "Packet",
      caseName: "Carton",
    });
  });

  it("should return Unknown when base unit is not found in options", async () => {
    vi.mocked(findActiveUnits).mockResolvedValue([] as never);

    const result = await getProductsService({
      page: 1,
      limit: 10,
      status: "all",
    });

    expect(result.products[0].baseUnit).toBe("Unknown");
  });
});

// ============================================
// GET PRODUCT BY ID
// ============================================

describe("getProductByIdService", () => {
  it("should return product details", async () => {
    vi.mocked(findProductById).mockResolvedValue(
      mockProduct as never,
    );

    const result = await getProductByIdService("product-001");

    expect(result).toMatchObject({
      id: "product-001",
      productName: "Maliban Biscuit",
      unitsPerCase: "24",
      minimumStock: "10",
      sellingPrice: "150.00",
    });
  });

  it("should throw when product does not exist", async () => {
    vi.mocked(findProductById).mockResolvedValue(null as never);

    await expect(
      getProductByIdService("unknown-id"),
    ).rejects.toThrow("Product not found.");
  });
});

// ============================================
// UPDATE PRODUCT
// ============================================

describe("updateProductService", () => {
  it("should update an existing product", async () => {
    vi.mocked(findProductById).mockResolvedValue(
      mockProduct as never,
    );

    vi.mocked(updateProduct).mockResolvedValue({
      ...mockProduct,
      productName: "Updated Biscuit",
    } as never);

    const result = await updateProductService(
      "product-001",
      {
        productName: "Updated Biscuit",
      },
    );

    expect(result).toMatchObject({
      productName: "Updated Biscuit",
    });
  });

  it("should reject when product does not exist", async () => {
    vi.mocked(findProductById).mockResolvedValue(null as never);

    await expect(
      updateProductService("unknown-id", {
        productName: "Updated Biscuit",
      }),
    ).rejects.toThrow("Product not found.");
  });

  it("should reject updating an inactive product", async () => {
    vi.mocked(findProductById).mockResolvedValue({
      ...mockProduct,
      isActive: false,
    } as never);

    await expect(
      updateProductService("product-001", {
        productName: "Updated Biscuit",
      }),
    ).rejects.toThrow(
      "Inactive products cannot be edited.",
    );

    expect(updateProduct).not.toHaveBeenCalled();
  });

  it("should reject duplicate SKU during update", async () => {
    vi.mocked(findProductById).mockResolvedValue(
      mockProduct as never,
    );

    vi.mocked(findProductBySkuExceptId).mockResolvedValue(
      {
        ...mockProduct,
        id: "another-product",
      } as never,
    );

    await expect(
      updateProductService("product-001", {
        sku: "MUN-001",
      }),
    ).rejects.toThrow(
      "A product with this SKU already exists.",
    );
  });

  it("should allow updating with the existing SKU", async () => {
    vi.mocked(findProductById).mockResolvedValue(
      mockProduct as never,
    );

    vi.mocked(updateProduct).mockResolvedValue(
      mockProduct as never,
    );

    const result = await updateProductService(
      "product-001",
      {
        sku: "MAL-001",
      },
    );

    expect(result).toEqual(mockProduct);
    expect(findProductBySkuExceptId).not.toHaveBeenCalled();
  });

  it("should reject updating with an invalid category", async () => {
    vi.mocked(findProductById).mockResolvedValue(
      mockProduct as never,
    );

    vi.mocked(findCategoryById).mockResolvedValue(null as never);

    await expect(
      updateProductService("product-001", {
        categoryId: "invalid-category",
      }),
    ).rejects.toThrow(
      "Selected category is unavailable.",
    );
  });

  it("should reject updating with an invalid base unit", async () => {
    vi.mocked(findProductById).mockResolvedValue(
      mockProduct as never,
    );

    vi.mocked(findUnitById).mockResolvedValue(null as never);

    await expect(
      updateProductService("product-001", {
        baseUnitId: "invalid-unit",
      }),
    ).rejects.toThrow(
      "Selected base unit is unavailable.",
    );
  });

  it("should reject updating with an invalid case", async () => {
    vi.mocked(findProductById).mockResolvedValue(
      mockProduct as never,
    );

    vi.mocked(findCaseById).mockResolvedValue(null as never);

    await expect(
      updateProductService("product-001", {
        caseId: "invalid-case",
      }),
    ).rejects.toThrow(
      "Selected case is unavailable.",
    );
  });

  it("should throw when repository update returns null", async () => {
    vi.mocked(findProductById).mockResolvedValue(
      mockProduct as never,
    );

    vi.mocked(updateProduct).mockResolvedValue(null as never);

    await expect(
      updateProductService("product-001", {
        productName: "Updated Biscuit",
      }),
    ).rejects.toThrow("Unable to update product.");
  });
});

// ============================================
// DELETE PRODUCT
// ============================================

describe("deleteProductService", () => {
  it("should deactivate an active product", async () => {
    vi.mocked(findProductById).mockResolvedValue(
      mockProduct as never,
    );

    vi.mocked(softDeleteProduct).mockResolvedValue({
      ...mockProduct,
      isActive: false,
    } as never);

    const result = await deleteProductService("product-001");

    expect(result).toEqual({
      id: "product-001",
      isActive: false,
    });
  });

  it("should reject when product does not exist", async () => {
    vi.mocked(findProductById).mockResolvedValue(null as never);

    await expect(
      deleteProductService("unknown-id"),
    ).rejects.toThrow("Product not found.");
  });

  it("should reject deleting an already inactive product", async () => {
    vi.mocked(findProductById).mockResolvedValue({
      ...mockProduct,
      isActive: false,
    } as never);

    await expect(
      deleteProductService("product-001"),
    ).rejects.toThrow("Product is already inactive.");
  });

  it("should throw when repository cannot deactivate product", async () => {
    vi.mocked(findProductById).mockResolvedValue(
      mockProduct as never,
    );

    vi.mocked(softDeleteProduct).mockResolvedValue(null as never);

    await expect(
      deleteProductService("product-001"),
    ).rejects.toThrow("Unable to deactivate product.");
  });
});

// ============================================
// PRODUCT OPTIONS
// ============================================

describe("getProductOptionsService", () => {
  it("should return active categories, units and cases", async () => {
    vi.mocked(findActiveCategories).mockResolvedValue(
      [mockCategory] as never,
    );

    vi.mocked(findActiveUnits).mockResolvedValue(
      [mockUnit] as never,
    );

    vi.mocked(findActiveCases).mockResolvedValue(
      [mockCase] as never,
    );

    const result = await getProductOptionsService();

    expect(result).toEqual({
      categories: [
        {
          id: "category-001",
          categoryName: "Biscuits",
        },
      ],
      units: [
        {
          id: "unit-001",
          unitName: "Packet",
          unitCode: "PKT",
        },
      ],
      cases: [
        {
          id: "case-001",
          caseName: "Carton",
          caseCode: "CTN",
        },
      ],
    });
  });

  it("should return empty arrays when no active options exist", async () => {
    vi.mocked(findActiveCategories).mockResolvedValue([] as never);
    vi.mocked(findActiveUnits).mockResolvedValue([] as never);
    vi.mocked(findActiveCases).mockResolvedValue([] as never);

    const result = await getProductOptionsService();

    expect(result).toEqual({
      categories: [],
      units: [],
      cases: [],
    });
  });
});

// ============================================
// PRODUCT SUMMARY
// ============================================

describe("getProductSummaryService", () => {
  it("should return correct product and category summary", async () => {
    vi.mocked(countProducts).mockResolvedValue(
      [
        { ...mockProduct, isActive: true },
        { ...mockProduct, id: "product-002", isActive: true },
        { ...mockProduct, id: "product-003", isActive: false },
      ] as never,
    );

    vi.mocked(countCategories).mockResolvedValue(
      [
        mockCategory,
        {
          ...mockCategory,
          id: "category-002",
          isActive: false,
        },
      ] as never,
    );

    vi.mocked(findAllInventories).mockResolvedValue([] as never);

    const result = await getProductSummaryService();

    expect(result).toEqual({
      totalProducts: 2,
      totalCategories: 1,
      inactiveProducts: 1,
      lowStock: 2,
    });
  });

  it("should return zero counts when no records exist", async () => {
    vi.mocked(countProducts).mockResolvedValue([] as never);
    vi.mocked(countCategories).mockResolvedValue([] as never);
    vi.mocked(findAllInventories).mockResolvedValue([] as never);

    const result = await getProductSummaryService();

    expect(result).toEqual({
      totalProducts: 0,
      totalCategories: 0,
      inactiveProducts: 0,
      lowStock: 0,
    });
  });
});
