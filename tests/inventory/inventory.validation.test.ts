import { describe, expect, it } from "vitest";

import {
  inventoryListQuerySchema,
  inventoryTransactionQuerySchema,
} from "@/modules/inventory/inventory.validation";

describe("Inventory List Query Validation", () => {
  it("uses default pagination values", () => {
    const result = inventoryListQuerySchema.parse({});

    expect(result).toEqual({
      page: 1,
      limit: 10,
    });
  });

  it("accepts valid search parameters", () => {
    const result = inventoryListQuerySchema.parse({
      search: "Biscuit",
      page: "2",
      limit: "20",
    });

    expect(result).toEqual({
      search: "Biscuit",
      page: 2,
      limit: 20,
    });
  });

  it("accepts a valid category ID", () => {
    const categoryId =
      "550e8400-e29b-41d4-a716-446655440001";

    const result = inventoryListQuerySchema.parse({
      categoryId,
    });

    expect(result.categoryId).toBe(categoryId);
  });

  it("rejects an invalid category ID", () => {
    expect(() =>
      inventoryListQuerySchema.parse({
        categoryId: "invalid-id",
      }),
    ).toThrow();
  });

  it("rejects invalid page numbers", () => {
    expect(() =>
      inventoryListQuerySchema.parse({
        page: "0",
      }),
    ).toThrow();
  });

  it("rejects negative page numbers", () => {
    expect(() =>
      inventoryListQuerySchema.parse({
        page: "-1",
      }),
    ).toThrow();
  });

  it("rejects limits greater than 100", () => {
    expect(() =>
      inventoryListQuerySchema.parse({
        limit: "101",
      }),
    ).toThrow();
  });

  it("rejects non-numeric pagination values", () => {
    expect(() =>
      inventoryListQuerySchema.parse({
        page: "invalid",
      }),
    ).toThrow();
  });

  it("trims search whitespace", () => {
    const result = inventoryListQuerySchema.parse({
      search: "  Biscuit  ",
    });

    expect(result.search).toBe("Biscuit");
  });
});

describe("Inventory Transaction Query Validation", () => {
  it("uses default pagination values", () => {
    const result =
      inventoryTransactionQuerySchema.parse({});

    expect(result).toEqual({
      page: 1,
      limit: 10,
    });
  });

  it("accepts valid pagination values", () => {
    const result =
      inventoryTransactionQuerySchema.parse({
        page: "2",
        limit: "25",
      });

    expect(result).toEqual({
      page: 2,
      limit: 25,
    });
  });

  it("rejects invalid pagination values", () => {
    expect(() =>
      inventoryTransactionQuerySchema.parse({
        page: "0",
      }),
    ).toThrow();
  });

  it("rejects limits greater than 100", () => {
    expect(() =>
      inventoryTransactionQuerySchema.parse({
        limit: "150",
      }),
    ).toThrow();
  });
});