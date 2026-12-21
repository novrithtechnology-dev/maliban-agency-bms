import { createProductSchema, productIdSchema, productListQuerySchema, updateProductSchema } from "@/modules/products/product.validation";
import { describe, expect, it } from "vitest";



const validProduct = {
  productName: "Maliban Biscuit",
  sku: "mal-001",
  categoryId: "550e8400-e29b-41d4-a716-446655440000",
  baseUnitId: "550e8400-e29b-41d4-a716-446655440001",
  caseId: "550e8400-e29b-41d4-a716-446655440002",
  unitsPerCase: 24,
  minimumStock: 10,
  sellingPrice: 150,
};

describe("createProductSchema", () => {
  it("should validate a valid product", () => {
    const result = createProductSchema.safeParse(validProduct);

    expect(result.success).toBe(true);
  });

  it("should trim product name", () => {
    const result = createProductSchema.parse({
      ...validProduct,
      productName: "  Maliban Biscuit  ",
    });

    expect(result.productName).toBe("Maliban Biscuit");
  });

  it("should convert SKU to uppercase", () => {
    const result = createProductSchema.parse({
      ...validProduct,
      sku: "mal-001",
    });

    expect(result.sku).toBe("MAL-001");
  });

  it("should reject an empty product name", () => {
    const result = createProductSchema.safeParse({
      ...validProduct,
      productName: "",
    });

    expect(result.success).toBe(false);
  });

  it("should reject a missing SKU", () => {
    const { sku, ...product } = validProduct;

    const result = createProductSchema.safeParse(product);

    expect(result.success).toBe(false);
  });

  it("should reject an invalid base unit ID", () => {
    const result = createProductSchema.safeParse({
      ...validProduct,
      baseUnitId: "invalid-id",
    });

    expect(result.success).toBe(false);
  });

  it("should allow nullable category and case IDs", () => {
    const result = createProductSchema.safeParse({
      ...validProduct,
      categoryId: null,
      caseId: null,
    });

    expect(result.success).toBe(true);
  });

  it("should apply default numeric values", () => {
    const result = createProductSchema.parse({
      productName: "Maliban Biscuit",
      sku: "MAL-001",
      baseUnitId: validProduct.baseUnitId,
    });

    expect(result.unitsPerCase).toBe(0);
    expect(result.minimumStock).toBe(0);
    expect(result.sellingPrice).toBe(0);
  });

  it("should reject negative selling price", () => {
    const result = createProductSchema.safeParse({
      ...validProduct,
      sellingPrice: -100,
    });

    expect(result.success).toBe(false);
  });

  it("should reject negative minimum stock", () => {
    const result = createProductSchema.safeParse({
      ...validProduct,
      minimumStock: -5,
    });

    expect(result.success).toBe(false);
  });

  it("should reject invalid numeric values", () => {
    const result = createProductSchema.safeParse({
      ...validProduct,
      sellingPrice: "invalid",
    });

    expect(result.success).toBe(false);
  });
});

describe("updateProductSchema", () => {
  it("should validate a valid product update", () => {
    const result = updateProductSchema.safeParse({
      productName: "Updated Biscuit",
      sellingPrice: 200,
    });

    expect(result.success).toBe(true);
  });

  it("should reject an empty update object", () => {
    const result = updateProductSchema.safeParse({});

    expect(result.success).toBe(false);
  });

  it("should allow updating only product name", () => {
    const result = updateProductSchema.safeParse({
      productName: "Updated Product",
    });

    expect(result.success).toBe(true);
  });

  it("should allow updating product active status", () => {
    const result = updateProductSchema.safeParse({
      isActive: false,
    });

    expect(result.success).toBe(true);
  });

  it("should convert updated SKU to uppercase", () => {
    const result = updateProductSchema.parse({
      sku: "mal-002",
    });

    expect(result.sku).toBe("MAL-002");
  });

  it("should reject negative updated selling price", () => {
    const result = updateProductSchema.safeParse({
      sellingPrice: -50,
    });

    expect(result.success).toBe(false);
  });

  it("should allow clearing category and case references", () => {
    const result = updateProductSchema.safeParse({
      categoryId: null,
      caseId: null,
    });

    expect(result.success).toBe(true);
  });
});

describe("productListQuerySchema", () => {
  it("should validate a valid product list query", () => {
    const result = productListQuerySchema.safeParse({
      search: "biscuit",
      status: "active",
      page: 1,
      limit: 10,
    });

    expect(result.success).toBe(true);
  });

  it("should apply default query values", () => {
    const result = productListQuerySchema.parse({});

    expect(result.status).toBe("active");
    expect(result.page).toBe(1);
    expect(result.limit).toBe(10);
  });

  it("should convert page and limit strings into numbers", () => {
    const result = productListQuerySchema.parse({
      page: "2",
      limit: "20",
    });

    expect(result.page).toBe(2);
    expect(result.limit).toBe(20);
  });

  it("should reject an invalid status", () => {
    const result = productListQuerySchema.safeParse({
      status: "deleted",
    });

    expect(result.success).toBe(false);
  });

  it("should reject page numbers below 1", () => {
    const result = productListQuerySchema.safeParse({
      page: 0,
    });

    expect(result.success).toBe(false);
  });

  it("should reject limits above 100", () => {
    const result = productListQuerySchema.safeParse({
      limit: 101,
    });

    expect(result.success).toBe(false);
  });

  it("should reject invalid category IDs", () => {
    const result = productListQuerySchema.safeParse({
      categoryId: "invalid-id",
    });

    expect(result.success).toBe(false);
  });

  it("should trim search input", () => {
    const result = productListQuerySchema.parse({
      search: "  biscuit  ",
    });

    expect(result.search).toBe("biscuit");
  });
});

describe("productIdSchema", () => {
  it("should validate a valid UUID", () => {
    const result = productIdSchema.safeParse({
      id: validProduct.baseUnitId,
    });

    expect(result.success).toBe(true);
  });

  it("should reject an invalid UUID", () => {
    const result = productIdSchema.safeParse({
      id: "invalid-id",
    });

    expect(result.success).toBe(false);
  });

  it("should reject a missing ID", () => {
    const result = productIdSchema.safeParse({});

    expect(result.success).toBe(false);
  });
});