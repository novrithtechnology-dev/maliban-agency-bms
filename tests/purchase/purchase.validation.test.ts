
import { describe, expect, it } from "vitest";

import {
  createPurchaseSchema,
  updatePurchaseSchema,
  purchaseListQuerySchema,
  purchaseIdSchema,
} from "@/modules/purchases/purchase.validation";

const validSupplierId = "550e8400-e29b-41d4-a716-446655440000";
const validProductId = "550e8400-e29b-41d4-a716-446655440001";

const validPurchase = {
  supplierId: validSupplierId,
  supplierInvoiceNo: "INV-001",
  purchaseDate: "2026-12-23",
  discount: 0,
  taxAmount: 0,
  notes: "Test purchase",
  items: [
    {
      productId: validProductId,
      caseQuantity: 2,
      additionalQuantity: 5,
      unitsPerCase: 60,
      unitCost: 100,
      sellingPrice: 150,
      discount: 0,
    },
  ],
};

describe("createPurchaseSchema", () => {
  it("accepts valid purchase data", () => {
    expect(createPurchaseSchema.safeParse(validPurchase).success).toBe(true);
  });

  it("rejects invalid supplier ID", () => {
    const result = createPurchaseSchema.safeParse({
      ...validPurchase,
      supplierId: "invalid-id",
    });

    expect(result.success).toBe(false);
  });

  it("rejects empty purchase items", () => {
    const result = createPurchaseSchema.safeParse({
      ...validPurchase,
      items: [],
    });

    expect(result.success).toBe(false);
  });

  it("rejects invalid product ID", () => {
    const result = createPurchaseSchema.safeParse({
      ...validPurchase,
      items: [{ ...validPurchase.items[0], productId: "invalid" }],
    });

    expect(result.success).toBe(false);
  });

  it("rejects negative case quantity", () => {
    const result = createPurchaseSchema.safeParse({
      ...validPurchase,
      items: [{ ...validPurchase.items[0], caseQuantity: -1 }],
    });

    expect(result.success).toBe(false);
  });

  it("rejects negative additional quantity", () => {
    const result = createPurchaseSchema.safeParse({
      ...validPurchase,
      items: [{ ...validPurchase.items[0], additionalQuantity: -1 }],
    });

    expect(result.success).toBe(false);
  });

  it("rejects zero unit cost", () => {
    const result = createPurchaseSchema.safeParse({
      ...validPurchase,
      items: [{ ...validPurchase.items[0], unitCost: 0 }],
    });

    expect(result.success).toBe(false);
  });

  it("rejects negative selling price", () => {
    const result = createPurchaseSchema.safeParse({
      ...validPurchase,
      items: [{ ...validPurchase.items[0], sellingPrice: -10 }],
    });

    expect(result.success).toBe(false);
  });

  it("rejects item with zero purchase quantity", () => {
    const result = createPurchaseSchema.safeParse({
      ...validPurchase,
      items: [
        {
          ...validPurchase.items[0],
          caseQuantity: 0,
          additionalQuantity: 0,
        },
      ],
    });

    expect(result.success).toBe(false);
  });

  it("applies default values for optional numeric fields", () => {
    const result = createPurchaseSchema.safeParse({
      supplierId: validSupplierId,
      purchaseDate: "2026-12-23",
      items: [
        {
          productId: validProductId,
          unitCost: 100,
          caseQuantity: 1,
        },
      ],
    });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data.discount).toBe(0);
      expect(result.data.taxAmount).toBe(0);
      expect(result.data.items[0].additionalQuantity).toBe(0);
      expect(result.data.items[0].sellingPrice).toBe(0);
    }
  });

  it("rejects more than 500 purchase items", () => {
    const result = createPurchaseSchema.safeParse({
      ...validPurchase,
      items: Array.from({ length: 501 }, () => validPurchase.items[0]),
    });

    expect(result.success).toBe(false);
  });
});

describe("updatePurchaseSchema", () => {
  it("accepts valid partial update", () => {
    expect(
      updatePurchaseSchema.safeParse({ notes: "Updated purchase" }).success,
    ).toBe(true);
  });

  it("accepts valid items update", () => {
    expect(
      updatePurchaseSchema.safeParse({
        items: validPurchase.items,
      }).success,
    ).toBe(true);
  });

  it("rejects empty update object", () => {
    expect(updatePurchaseSchema.safeParse({}).success).toBe(false);
  });

  it("rejects negative discount", () => {
    expect(
      updatePurchaseSchema.safeParse({ discount: -100 }).success,
    ).toBe(false);
  });

  it("rejects empty items array", () => {
    expect(
      updatePurchaseSchema.safeParse({ items: [] }).success,
    ).toBe(false);
  });
});

describe("purchaseListQuerySchema", () => {
  it("accepts valid query parameters", () => {
    const result = purchaseListQuerySchema.safeParse({
      page: "1",
      limit: "10",
      status: "POSTED",
    });

    expect(result.success).toBe(true);
  });

  it("uses default pagination values", () => {
    const result = purchaseListQuerySchema.safeParse({});

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data.page).toBe(1);
      expect(result.data.limit).toBe(10);
      expect(result.data.status).toBe("all");
    }
  });

  it("rejects unsupported purchase status", () => {
    expect(
      purchaseListQuerySchema.safeParse({ status: "PENDING" }).success,
    ).toBe(false);
  });

  it("rejects invalid page number", () => {
    expect(
      purchaseListQuerySchema.safeParse({ page: "0" }).success,
    ).toBe(false);
  });

  it("rejects limit above 100", () => {
    expect(
      purchaseListQuerySchema.safeParse({ limit: "101" }).success,
    ).toBe(false);
  });

  it("rejects invalid date range", () => {
    expect(
      purchaseListQuerySchema.safeParse({
        fromDate: "2026-12-25",
        toDate: "2026-12-20",
      }).success,
    ).toBe(false);
  });
});

describe("purchaseIdSchema", () => {
  it("accepts valid UUID", () => {
    expect(
      purchaseIdSchema.safeParse({
        id: validSupplierId,
      }).success,
    ).toBe(true);
  });

  it("rejects invalid UUID", () => {
    expect(
      purchaseIdSchema.safeParse({
        id: "invalid-id",
      }).success,
    ).toBe(false);
  });
});
