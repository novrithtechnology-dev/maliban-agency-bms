
import { describe, expect, it } from "vitest";

import {
  createLoadingSummarySchema,
  updateLoadingSummarySchema,
  loadingSummaryListQuerySchema,
  loadingSummaryIdSchema,
} from "@/modules/loading-summary/loading-summary.validation";

const salesRepId = "550e8400-e29b-41d4-a716-446655440001";
const productId = "550e8400-e29b-41d4-a716-446655440002";

const validItem = {
  productId,
  unitRate: 100,
  caseQuantity: 2,
  unitQuantity: 5,
  freeQuantity: 3,
  returnQuantity: 0,
  returnFreeQuantity: 0,
};

const validInput = {
  salesRepId,
  invoiceNumbers: "INV-001, INV-002",
  invoiceDate: "2026-12-28",
  remarks: "Test loading summary",
  items: [validItem],
};

describe("Loading Summary Validation", () => {
  // ============================================
  // CREATE LOADING SUMMARY
  // ============================================

  describe("createLoadingSummarySchema", () => {
    it("accepts valid loading summary data", () => {
      const result = createLoadingSummarySchema.safeParse(validInput);

      expect(result.success).toBe(true);
    });

    it("rejects an invalid sales representative ID", () => {
      const result = createLoadingSummarySchema.safeParse({
        ...validInput,
        salesRepId: "invalid-id",
      });

      expect(result.success).toBe(false);
    });

    it("rejects an invalid invoice date", () => {
      const result = createLoadingSummarySchema.safeParse({
        ...validInput,
        invoiceDate: "invalid-date",
      });

      expect(result.success).toBe(false);
    });

    it("rejects an empty item list", () => {
      const result = createLoadingSummarySchema.safeParse({
        ...validInput,
        items: [],
      });

      expect(result.success).toBe(false);
    });

    it("rejects a missing item list", () => {
      const { items, ...input } = validInput;

      const result = createLoadingSummarySchema.safeParse(input);

      expect(result.success).toBe(false);
    });

    it("rejects an invalid product ID", () => {
      const result = createLoadingSummarySchema.safeParse({
        ...validInput,
        items: [
          {
            ...validItem,
            productId: "invalid-id",
          },
        ],
      });

      expect(result.success).toBe(false);
    });

    it("rejects negative case quantity", () => {
      const result = createLoadingSummarySchema.safeParse({
        ...validInput,
        items: [
          {
            ...validItem,
            caseQuantity: -1,
          },
        ],
      });

      expect(result.success).toBe(false);
    });

    it("rejects negative unit quantity", () => {
      const result = createLoadingSummarySchema.safeParse({
        ...validInput,
        items: [
          {
            ...validItem,
            unitQuantity: -1,
          },
        ],
      });

      expect(result.success).toBe(false);
    });

    it("rejects negative free quantity", () => {
      const result = createLoadingSummarySchema.safeParse({
        ...validInput,
        items: [
          {
            ...validItem,
            freeQuantity: -1,
          },
        ],
      });

      expect(result.success).toBe(false);
    });

    it("rejects negative return quantity", () => {
      const result = createLoadingSummarySchema.safeParse({
        ...validInput,
        items: [
          {
            ...validItem,
            returnQuantity: -1,
          },
        ],
      });

      expect(result.success).toBe(false);
    });

    it("rejects negative return free quantity", () => {
      const result = createLoadingSummarySchema.safeParse({
        ...validInput,
        items: [
          {
            ...validItem,
            returnFreeQuantity: -1,
          },
        ],
      });

      expect(result.success).toBe(false);
    });

    it("rejects zero unit rate", () => {
      const result = createLoadingSummarySchema.safeParse({
        ...validInput,
        items: [
          {
            ...validItem,
            unitRate: 0,
          },
        ],
      });

      expect(result.success).toBe(false);
    });

    it("rejects negative unit rate", () => {
      const result = createLoadingSummarySchema.safeParse({
        ...validInput,
        items: [
          {
            ...validItem,
            unitRate: -100,
          },
        ],
      });

      expect(result.success).toBe(false);
    });

    it("rejects an item with zero invoice and free quantities", () => {
      const result = createLoadingSummarySchema.safeParse({
        ...validInput,
        items: [
          {
            ...validItem,
            caseQuantity: 0,
            unitQuantity: 0,
            freeQuantity: 0,
          },
        ],
      });

      expect(result.success).toBe(false);
    });

    it("accepts multiple loading summary items", () => {
      const result = createLoadingSummarySchema.safeParse({
        ...validInput,
        items: [
          validItem,
          {
            ...validItem,
            productId: "550e8400-e29b-41d4-a716-446655440003",
          },
        ],
      });

      expect(result.success).toBe(true);
    });

    it("accepts optional remarks as null", () => {
      const result = createLoadingSummarySchema.safeParse({
        ...validInput,
        remarks: null,
      });

      expect(result.success).toBe(true);
    });

    it("accepts optional invoice numbers as null", () => {
      const result = createLoadingSummarySchema.safeParse({
        ...validInput,
        invoiceNumbers: null,
      });

      expect(result.success).toBe(true);
    });
  });

  // ============================================
  // UPDATE LOADING SUMMARY
  // ============================================

  describe("updateLoadingSummarySchema", () => {
    it("accepts valid partial update data", () => {
      const result = updateLoadingSummarySchema.safeParse({
        remarks: "Updated remarks",
      });

      expect(result.success).toBe(true);
    });

    it("accepts updating loading summary items", () => {
      const result = updateLoadingSummarySchema.safeParse({
        items: [validItem],
      });

      expect(result.success).toBe(true);
    });

    it("rejects an empty update object", () => {
      const result = updateLoadingSummarySchema.safeParse({});

      expect(result.success).toBe(false);
    });

    it("rejects an invalid sales representative ID", () => {
      const result = updateLoadingSummarySchema.safeParse({
        salesRepId: "invalid-id",
      });

      expect(result.success).toBe(false);
    });

    it("rejects an empty item list when items are provided", () => {
      const result = updateLoadingSummarySchema.safeParse({
        items: [],
      });

      expect(result.success).toBe(false);
    });

    it("rejects negative discount-like numeric values in item quantities", () => {
      const result = updateLoadingSummarySchema.safeParse({
        items: [
          {
            ...validItem,
            returnQuantity: -5,
          },
        ],
      });

      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // LIST QUERY
  // ============================================

  describe("loadingSummaryListQuerySchema", () => {
    it("accepts valid list query parameters", () => {
      const result = loadingSummaryListQuerySchema.safeParse({
        search: "LDS-00001",
        salesRepId,
        status: "DRAFT",
        page: "1",
        limit: "10",
      });

      expect(result.success).toBe(true);
    });

    it("uses default pagination values", () => {
      const result = loadingSummaryListQuerySchema.safeParse({});

      expect(result.success).toBe(true);

      if (result.success) {
        expect(result.data.page).toBe(1);
        expect(result.data.limit).toBe(10);
      }
    });

    it("rejects an invalid status", () => {
      const result = loadingSummaryListQuerySchema.safeParse({
        status: "INVALID",
      });

      expect(result.success).toBe(false);
    });

    it("rejects an invalid sales representative ID", () => {
      const result = loadingSummaryListQuerySchema.safeParse({
        salesRepId: "invalid-id",
      });

      expect(result.success).toBe(false);
    });

    it("rejects a page number below one", () => {
      const result = loadingSummaryListQuerySchema.safeParse({
        page: "0",
      });

      expect(result.success).toBe(false);
    });

    it("rejects a limit above 100", () => {
      const result = loadingSummaryListQuerySchema.safeParse({
        limit: "101",
      });

      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // ID VALIDATION
  // ============================================

  describe("loadingSummaryIdSchema", () => {
    it("accepts a valid UUID", () => {
      const result = loadingSummaryIdSchema.safeParse({
        id: "550e8400-e29b-41d4-a716-446655440003",
      });

      expect(result.success).toBe(true);
    });

    it("rejects an invalid UUID", () => {
      const result = loadingSummaryIdSchema.safeParse({
        id: "invalid-id",
      });

      expect(result.success).toBe(false);
    });
  });
});
