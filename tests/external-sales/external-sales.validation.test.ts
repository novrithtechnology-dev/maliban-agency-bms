
import { describe, expect, it } from "vitest";
import {
  createExternalSaleSchema,
  updateExternalSaleSchema,
  externalSaleListQuerySchema,
} from "@/modules/external-sales/external-sales.validation";

const validItem = {
  dealerName: "ABC Stores",
  billNumber: "BILL-001",
  grossSale: 10000,
  discount: 500,
  marketReturn: 1000,
  creditGiven: 2000,
  cashCollection: 5000,
  chequeNumber: "CHQ-001",
  chequeAmount: 1500,
};

const validSummary = {
  summaryDate: "2026-12-29",
  areaName: "Deiyandara",
  routeName: "Route 01",
  notes: "Daily sales",
  items: [validItem],
};

describe("External Sales Validation", () => {
  describe("Create External Sale", () => {
    it("accepts a valid summary with multiple dealer bills", () => {
      const result = createExternalSaleSchema.safeParse({
        ...validSummary,
        items: [
          validItem,
          { ...validItem, dealerName: "XYZ Stores" },
        ],
      });

      expect(result.success).toBe(true);
    });

    it("rejects a summary without dealer bills", () => {
      const result = createExternalSaleSchema.safeParse({
        ...validSummary,
        items: [],
      });

      expect(result.success).toBe(false);
    });

    it("rejects an empty dealer name", () => {
      const result = createExternalSaleSchema.safeParse({
        ...validSummary,
        items: [{ ...validItem, dealerName: " " }],
      });

      expect(result.success).toBe(false);
    });

    it("rejects negative monetary values", () => {
      const result = createExternalSaleSchema.safeParse({
        ...validSummary,
        items: [{ ...validItem, grossSale: -100 }],
      });

      expect(result.success).toBe(false);
    });

    it("does not accept rotation as an input field", () => {
      const result = createExternalSaleSchema.safeParse({
        ...validSummary,
        items: [{ ...validItem, rotation: 500 }],
      });

      expect(result.success).toBe(true);

      if (result.success) {
        expect(result.data.items[0]).not.toHaveProperty("rotation");
      }
    });
  });

  describe("Update External Sale", () => {
    it("accepts partial summary updates", () => {
      const result = updateExternalSaleSchema.safeParse({
        areaName: "Matara",
      });

      expect(result.success).toBe(true);
    });

    it("rejects an empty update", () => {
      const result = updateExternalSaleSchema.safeParse({});

      expect(result.success).toBe(false);
    });
  });

  describe("External Sale List Query", () => {
    it("uses default pagination values", () => {
      const result = externalSaleListQuerySchema.parse({});

      expect(result.page).toBe(1);
      expect(result.limit).toBe(10);
    });

    it("rejects an invalid date range", () => {
      const result = externalSaleListQuerySchema.safeParse({
        fromDate: "2026-12-30",
        toDate: "2026-12-01",
      });

      expect(result.success).toBe(false);
    });
  });
});
