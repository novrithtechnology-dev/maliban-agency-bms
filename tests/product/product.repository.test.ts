import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  productQuery,
  categoryQuery,
  unitQuery,
  caseQuery,
} = vi.hoisted(() => {
  const createQuery = () => ({
    where: vi.fn(),
    orderBy: vi.fn(),
    first: vi.fn(),
    all: vi.fn(),
    create: vi.fn(),
    updateFirst: vi.fn(),
  });

  const product = createQuery();
  const category = createQuery();
  const unit = createQuery();
  const productCase = createQuery();

  product.where.mockReturnValue(product);
  product.orderBy.mockReturnValue(product);
  category.where.mockReturnValue(category);
  unit.where.mockReturnValue(unit);
  productCase.where.mockReturnValue(productCase);

  return {
    productQuery: product,
    categoryQuery: category,
    unitQuery: unit,
    caseQuery: productCase,
  };
});

vi.mock("@/prisma/db", () => ({
  db: {
    orm: {
      public: {
        Product: productQuery,
        Category: categoryQuery,
        Unit: unitQuery,
        Case: caseQuery,
      },
    },
  },
}));

import {
  countCategories,
  countProducts,
  createProduct,
  findActiveCases,
  findActiveCategories,
  findActiveUnits,
  findAllProducts,
  findCaseById,
  findCategoryById,
  findProductById,
  findProductBySku,
  findProductBySkuExceptId,
  findUnitById,
  softDeleteProduct,
  updateProduct,
} from "@/modules/products/product.repository";

const createInput = {
  productName: "Maliban Biscuit",
  sku: "MAL-001",
  categoryId: "category-001",
  baseUnitId: "unit-001",
  caseId: "case-001",
  unitsPerCase: 24,
  minimumStock: 10,
  sellingPrice: 150.5,
};

const productRecord = {
  id: "product-001",
  productName: "Maliban Biscuit",
  sku: "MAL-001",
  categoryId: "category-001",
  baseUnitId: "unit-001",
  caseId: "case-001",
  isActive: true,
};

beforeEach(() => {
  vi.clearAllMocks();

  productQuery.where.mockReturnValue(productQuery);
  productQuery.orderBy.mockReturnValue(productQuery);
  categoryQuery.where.mockReturnValue(categoryQuery);
  unitQuery.where.mockReturnValue(unitQuery);
  caseQuery.where.mockReturnValue(caseQuery);
});

// ============================================
// PRODUCT LOOKUPS
// ============================================

describe("Product lookups", () => {
  it("should find product by ID", async () => {
    productQuery.first.mockResolvedValue(productRecord);

    const result = await findProductById("product-001");

    expect(productQuery.where).toHaveBeenCalledWith({
      id: "product-001",
    });

    expect(productQuery.first).toHaveBeenCalledOnce();
    expect(result).toBe(productRecord);
  });

  it("should find product by SKU", async () => {
    productQuery.first.mockResolvedValue(productRecord);

    const result = await findProductBySku("MAL-001");

    expect(productQuery.where).toHaveBeenCalledWith({
      sku: "MAL-001",
    });

    expect(productQuery.first).toHaveBeenCalledOnce();
    expect(result).toBe(productRecord);
  });

  it("should find product by SKU excluding a specific ID", async () => {
    productQuery.first.mockResolvedValue(null);

    const result = await findProductBySkuExceptId(
      "MAL-002",
      "product-001",
    );

    expect(productQuery.where).toHaveBeenNthCalledWith(
      1,
      { sku: "MAL-002" },
    );

    expect(productQuery.where).toHaveBeenCalledTimes(2);

    const exclusionPredicate =
      productQuery.where.mock.calls[1][0];

    expect(exclusionPredicate).toBeTypeOf("function");

    const neq = vi.fn().mockReturnValue("not-product-001");

    exclusionPredicate({
      id: { neq },
    });

    expect(neq).toHaveBeenCalledWith("product-001");
    expect(productQuery.first).toHaveBeenCalledOnce();
    expect(result).toBeNull();
  });
});

// ============================================
// CREATE PRODUCT
// ============================================

describe("createProduct", () => {
  it("should create product successfully", async () => {
    productQuery.create.mockResolvedValue(productRecord);

    const result = await createProduct(
      createInput,
      "user-001",
    );

    expect(productQuery.create).toHaveBeenCalledOnce();

    const payload =
      productQuery.create.mock.calls[0][0];

    expect(payload).toMatchObject({
      productName: "Maliban Biscuit",
      sku: "MAL-001",
      categoryId: "category-001",
      baseUnitId: "unit-001",
      caseId: "case-001",
      isActive: true,
      createdById: "user-001",
    });

    expect(payload.unitsPerCase.toString()).toBe("24");
    expect(payload.minimumStock.toString()).toBe("10");
    expect(payload.sellingPrice.toString()).toBe("150.5");

    expect(result).toBe(productRecord);
  });

  it("should store null for omitted category and case", async () => {
    productQuery.create.mockResolvedValue(productRecord);

    await createProduct(
      {
        ...createInput,
        categoryId: undefined,
        caseId: undefined,
      },
      "user-001",
    );

    const payload =
      productQuery.create.mock.calls[0][0];

    expect(payload.categoryId).toBeNull();
    expect(payload.caseId).toBeNull();
  });

  it("should default omitted numeric fields to zero", async () => {
    productQuery.create.mockResolvedValue(productRecord);

    await createProduct(
      {
        productName: "Water",
        sku: "WAT-001",
        baseUnitId: "unit-001",
      } as never,
      "user-001",
    );

    const payload =
      productQuery.create.mock.calls[0][0];

    expect(payload.unitsPerCase.toString()).toBe("0");
    expect(payload.minimumStock.toString()).toBe("0");
    expect(payload.sellingPrice.toString()).toBe("0");
  });

  it("should return the created product", async () => {
    productQuery.create.mockResolvedValue(productRecord);

    await expect(
      createProduct(createInput, "user-001"),
    ).resolves.toBe(productRecord);
  });
});

// ============================================
// UPDATE PRODUCT
// ============================================

describe("updateProduct", () => {
  it("should update all supplied fields", async () => {
    productQuery.updateFirst.mockResolvedValue(productRecord);

    const input = {
      productName: "Updated Biscuit",
      sku: "MAL-002",
      categoryId: "category-002",
      baseUnitId: "unit-002",
      caseId: "case-002",
      unitsPerCase: 12,
      minimumStock: 5,
      sellingPrice: 175.25,
      isActive: false,
    };

    const result = await updateProduct(
      "product-001",
      input,
    );

    expect(productQuery.where).toHaveBeenCalledWith({
      id: "product-001",
    });

    expect(productQuery.updateFirst).toHaveBeenCalledOnce();

    const payload =
      productQuery.updateFirst.mock.calls[0][0];

    expect(payload).toMatchObject({
      productName: "Updated Biscuit",
      sku: "MAL-002",
      categoryId: "category-002",
      baseUnitId: "unit-002",
      caseId: "case-002",
      isActive: false,
    });

    expect(payload.unitsPerCase.toString()).toBe("12");
    expect(payload.minimumStock.toString()).toBe("5");
    expect(payload.sellingPrice.toString()).toBe("175.25");

    expect(result).toBe(productRecord);
  });

  it("should only include explicitly supplied fields", async () => {
    productQuery.updateFirst.mockResolvedValue(productRecord);

    await updateProduct("product-001", {
      productName: "Renamed Product",
    });

    expect(productQuery.updateFirst).toHaveBeenCalledWith({
      productName: "Renamed Product",
    });
  });

  it("should preserve explicitly supplied null references", async () => {
    productQuery.updateFirst.mockResolvedValue(productRecord);

    await updateProduct("product-001", {
      categoryId: null,
      caseId: null,
    });

    expect(productQuery.updateFirst).toHaveBeenCalledWith({
      categoryId: null,
      caseId: null,
    });
  });

  it("should return null when product is not found", async () => {
    productQuery.updateFirst.mockResolvedValue(null);

    await expect(
      updateProduct("missing-product", {
        productName: "New name",
      }),
    ).resolves.toBeNull();
  });
});

// ============================================
// SOFT DELETE
// ============================================

describe("softDeleteProduct", () => {
  it("should deactivate an active product", async () => {
    productQuery.updateFirst.mockResolvedValue({
      ...productRecord,
      isActive: false,
    });

    const result = await softDeleteProduct("product-001");

    expect(productQuery.where).toHaveBeenNthCalledWith(
      1,
      { id: "product-001" },
    );

    expect(productQuery.where).toHaveBeenNthCalledWith(
      2,
      { isActive: true },
    );

    expect(productQuery.updateFirst).toHaveBeenCalledWith({
      isActive: false,
    });

    expect(result).toMatchObject({
      isActive: false,
    });
  });

  it("should return null when no active product matches", async () => {
    productQuery.updateFirst.mockResolvedValue(null);

    await expect(
      softDeleteProduct("inactive-product"),
    ).resolves.toBeNull();
  });
});

// ============================================
// PRODUCT LIST AND COUNTS
// ============================================

describe("Product list and count queries", () => {
  it("should order products by createdAt descending", async () => {
    const records = [productRecord];

    productQuery.all.mockResolvedValue(records);

    const result = await findAllProducts();

    expect(productQuery.orderBy).toHaveBeenCalledOnce();

    expect(
      productQuery.orderBy.mock.calls[0][0],
    ).toBeTypeOf("function");

    const orderExpression =
      productQuery.orderBy.mock.calls[0][0];

    const desc = vi.fn().mockReturnValue("createdAt-desc");

    orderExpression({
      createdAt: { desc },
    });

    expect(desc).toHaveBeenCalledOnce();
    expect(productQuery.all).toHaveBeenCalledOnce();
    expect(result).toBe(records);
  });

  it("should return all product records from countProducts", async () => {
    const records = [productRecord];

    productQuery.all.mockResolvedValue(records);

    await expect(countProducts()).resolves.toBe(records);

    expect(productQuery.all).toHaveBeenCalledOnce();
  });
});

// ============================================
// CATEGORY
// ============================================

describe("Category repository methods", () => {
  it("should find category by ID", async () => {
    const category = {
      id: "category-001",
      categoryName: "Biscuits",
    };

    categoryQuery.first.mockResolvedValue(category);

    const result = await findCategoryById("category-001");

    expect(categoryQuery.where).toHaveBeenCalledWith({
      id: "category-001",
    });

    expect(categoryQuery.first).toHaveBeenCalledOnce();
    expect(result).toBe(category);
  });

  it("should return active categories", async () => {
    const categories = [
      {
        id: "category-001",
        isActive: true,
      },
    ];

    categoryQuery.all.mockResolvedValue(categories);

    const result = await findActiveCategories();

    expect(categoryQuery.where).toHaveBeenCalledWith({
      isActive: true,
    });

    expect(categoryQuery.all).toHaveBeenCalledOnce();
    expect(result).toBe(categories);
  });

  it("should return all category records from countCategories", async () => {
    const categories = [
      {
        id: "category-001",
        isActive: true,
      },
    ];

    categoryQuery.all.mockResolvedValue(categories);

    await expect(countCategories()).resolves.toBe(categories);

    expect(categoryQuery.all).toHaveBeenCalledOnce();
  });
});

// ============================================
// UNIT
// ============================================

describe("Unit repository methods", () => {
  it("should find unit by ID", async () => {
    const unit = {
      id: "unit-001",
      unitName: "Packet",
    };

    unitQuery.first.mockResolvedValue(unit);

    const result = await findUnitById("unit-001");

    expect(unitQuery.where).toHaveBeenCalledWith({
      id: "unit-001",
    });

    expect(unitQuery.first).toHaveBeenCalledOnce();
    expect(result).toBe(unit);
  });

  it("should return active units", async () => {
    const units = [
      {
        id: "unit-001",
        isActive: true,
      },
    ];

    unitQuery.all.mockResolvedValue(units);

    const result = await findActiveUnits();

    expect(unitQuery.where).toHaveBeenCalledWith({
      isActive: true,
    });

    expect(unitQuery.all).toHaveBeenCalledOnce();
    expect(result).toBe(units);
  });
});

// ============================================
// CASE
// ============================================

describe("Case repository methods", () => {
  it("should find case by ID", async () => {
    const productCase = {
      id: "case-001",
      caseName: "Carton",
    };

    caseQuery.first.mockResolvedValue(productCase);

    const result = await findCaseById("case-001");

    expect(caseQuery.where).toHaveBeenCalledWith({
      id: "case-001",
    });

    expect(caseQuery.first).toHaveBeenCalledOnce();
    expect(result).toBe(productCase);
  });

  it("should return active cases", async () => {
    const cases = [
      {
        id: "case-001",
        isActive: true,
      },
    ];

    caseQuery.all.mockResolvedValue(cases);

    const result = await findActiveCases();

    expect(caseQuery.where).toHaveBeenCalledWith({
      isActive: true,
    });

    expect(caseQuery.all).toHaveBeenCalledOnce();
    expect(result).toBe(cases);
  });
});