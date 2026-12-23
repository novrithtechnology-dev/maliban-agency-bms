
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/modules/purchases/purchase.repository", () => ({
  createPurchase: vi.fn(),
  getPurchaseById: vi.fn(),
  getPurchases: vi.fn(),
  updatePurchase: vi.fn(),
  getPurchaseOptions: vi.fn(),
  getPurchaseSummary: vi.fn(),
  postPurchase: vi.fn(),
}));

import {
  createPurchase,
  getPurchaseById,
  getPurchases,
  updatePurchase,
  getPurchaseOptions,
  getPurchaseSummary,
  postPurchase,
} from "@/modules/purchases/purchase.repository";

import {
  createPurchaseService,
  getPurchasesService,
  getPurchaseByIdService,
  updatePurchaseService,
  getPurchaseOptionsService,
  getPurchaseSummaryService,
  postPurchaseService,
} from "@/modules/purchases/purchase.service";

const mocked = vi.mocked;

const purchaseId = "550e8400-e29b-41d4-a716-446655440000";
const userId = "550e8400-e29b-41d4-a716-446655440001";

const draftPurchase = {
  id: purchaseId,
  purchaseNumber: "PUR-00001",
  status: "DRAFT",
};

const purchaseInput = {
  supplierId: "550e8400-e29b-41d4-a716-446655440002",
  purchaseDate: new Date("2026-12-23"),
  discount: 0,
  taxAmount: 0,
  items: [
    {
      productId: "550e8400-e29b-41d4-a716-446655440003",
      caseQuantity: 1,
      additionalQuantity: 0,
      unitCost: 100,
      sellingPrice: 150,
      discount: 0,
    },
  ],
};

describe("Purchase Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("createPurchaseService", () => {
    it("creates a purchase", async () => {
      mocked(createPurchase).mockResolvedValue(draftPurchase as never);

      const result = await createPurchaseService(
        purchaseInput,
        userId,
      );

      expect(result).toEqual(draftPurchase);
      expect(createPurchase).toHaveBeenCalledWith(
        purchaseInput,
        userId,
      );
    });

    it("propagates repository errors", async () => {
      mocked(createPurchase).mockRejectedValue(
        new Error("Database error"),
      );

      await expect(
        createPurchaseService(purchaseInput, userId),
      ).rejects.toThrow("Database error");
    });
  });

  describe("getPurchasesService", () => {
    it("returns purchase list", async () => {
      const query = {
        page: 1,
        limit: 10,
        status: "all" as const,
      };

      const expected = {
        purchases: [],
        pagination: {
          page: 1,
          limit: 10,
          total: 0,
          totalPages: 0,
        },
      };

      mocked(getPurchases).mockResolvedValue(expected as never);

      const result = await getPurchasesService(query);

      expect(result).toEqual(expected);
    });
  });

  describe("getPurchaseByIdService", () => {
    it("returns purchase when found", async () => {
      mocked(getPurchaseById).mockResolvedValue(
        draftPurchase as never,
      );

      const result = await getPurchaseByIdService(purchaseId);

      expect(result).toEqual(draftPurchase);
    });

    it("throws when purchase does not exist", async () => {
      mocked(getPurchaseById).mockResolvedValue(null as never);

      await expect(
        getPurchaseByIdService(purchaseId),
      ).rejects.toThrow("Purchase not found.");
    });
  });

  describe("updatePurchaseService", () => {
    it("updates an existing draft purchase", async () => {
      mocked(getPurchaseById).mockResolvedValue(
        draftPurchase as never,
      );

      const updated = {
        ...draftPurchase,
        notes: "Updated",
      };

      mocked(updatePurchase).mockResolvedValue(updated as never);

      const result = await updatePurchaseService(
        purchaseId,
        { notes: "Updated" },
      );

      expect(result).toEqual(updated);
    });

    it("rejects updating a missing purchase", async () => {
      mocked(getPurchaseById).mockResolvedValue(null as never);

      await expect(
        updatePurchaseService(purchaseId, {
          notes: "Updated",
        }),
      ).rejects.toThrow("Purchase not found.");
    });

    it("rejects updating a posted purchase", async () => {
      mocked(getPurchaseById).mockResolvedValue({
        ...draftPurchase,
        status: "POSTED",
      } as never);

      await expect(
        updatePurchaseService(purchaseId, {
          notes: "Updated",
        }),
      ).rejects.toThrow(
        "Only draft purchases can be updated.",
      );

      expect(updatePurchase).not.toHaveBeenCalled();
    });
  });

  describe("getPurchaseOptionsService", () => {
    it("returns purchase options", async () => {
      const expected = {
        suppliers: [],
        products: [],
      };

      mocked(getPurchaseOptions).mockResolvedValue(
        expected as never,
      );

      expect(await getPurchaseOptionsService()).toEqual(expected);
    });
  });

  describe("getPurchaseSummaryService", () => {
    it("returns purchase summary", async () => {
      const expected = {
        totalPurchases: 0,
        totalSuppliers: 0,
        totalCases: "0",
        totalUnits: "0",
        totalPurchaseValue: "0",
        draftPurchases: 0,
        postedPurchases: 0,
      };

      mocked(getPurchaseSummary).mockResolvedValue(
        expected as never,
      );

      expect(await getPurchaseSummaryService()).toEqual(expected);
    });
  });
  describe("postPurchaseService", () => {
  it("posts a purchase successfully", async () => {
    const postedPurchase = {
      ...draftPurchase,
      status: "POSTED",
    };

    mocked(postPurchase).mockResolvedValue(
      postedPurchase as never,
    );

    const result = await postPurchaseService(
      purchaseId,
      userId,
    );

    expect(result).toEqual(postedPurchase);

    expect(postPurchase).toHaveBeenCalledWith(
      purchaseId,
      userId,
    );
  });

  it("propagates repository errors", async () => {
    mocked(postPurchase).mockRejectedValue(
      new Error("Purchase not found."),
    );

    await expect(
      postPurchaseService(purchaseId, userId),
    ).rejects.toThrow("Purchase not found.");
  });

  it("rejects already posted purchases", async () => {
    mocked(postPurchase).mockRejectedValue(
      new Error("Purchase is already posted."),
    );

    await expect(
      postPurchaseService(purchaseId, userId),
    ).rejects.toThrow("Purchase is already posted.");
  });
});
});
