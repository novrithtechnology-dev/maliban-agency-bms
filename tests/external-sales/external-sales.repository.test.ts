
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const create = vi.fn();
  const first = vi.fn();
  const all = vi.fn();
  const updateFirst = vi.fn();
  const deleteAll = vi.fn();
  const where = vi.fn();

  const model = () => ({
    where,
    first,
    all,
    create,
    updateFirst,
    deleteAll,
  });

  const models = {
    ExternalSale: model(),
    ExternalSaleItem: model(),
    NumberSequence: model(),
  };

  const orm = { public: models };
  const transaction = vi.fn();

  return {
    create,
    first,
    all,
    updateFirst,
    deleteAll,
    where,
    models,
    orm,
    transaction,
  };
});

vi.mock("@/prisma/db", () => ({
  db: {
    orm: mocks.orm,
    transaction: mocks.transaction,
  },
}));

import {
  createExternalSale,
  getExternalSaleById,
  getExternalSales,
  updateExternalSale,
  deleteExternalSale,
} from "@/modules/external-sales/external-sales.repository";

const externalSaleId = "550e8400-e29b-41d4-a716-446655440001";
const userId = "550e8400-e29b-41d4-a716-446655440002";

const summary = {
  id: externalSaleId,
  summaryNumber: "ESS-00001",
  summaryDate: new Date("2026-12-29T10:00:00"),
  areaName: "Deiyandara",
  routeName: "Route 01",
  notes: null,
  createdAt: new Date("2026-12-29T10:00:00"),
  createdById: userId,
};

const item = {
  id: "550e8400-e29b-41d4-a716-446655440003",
  externalSaleId,
  dealerName: "ABC Stores",
  billNumber: "BILL-001",
  grossSale: "10000",
  discount: "500",
  marketReturn: "500",
  rotation: "0",
  netSale: "9000",
  creditGiven: "2000",
  cashCollection: "5000",
  chequeNumber: "CHQ-001",
  chequeAmount: "2000",
  createdAt: new Date("2026-12-29T10:00:00"),
};

const createInput = {
  summaryDate: new Date("2026-12-29T10:00:00"),
  areaName: "Deiyandara",
  routeName: "Route 01",
  notes: "Test summary",
  items: [
    {
      dealerName: "ABC Stores",
      billNumber: "BILL-001",
      grossSale: 10000,
      discount: 500,
      marketReturn: 500,
      creditGiven: 2000,
      cashCollection: 5000,
      chequeNumber: "CHQ-001",
      chequeAmount: 2000,
    },
  ],
};

function setupModelMocks() {
  mocks.where.mockImplementation(() => ({
    where: mocks.where,
    first: mocks.first,
    all: mocks.all,
    updateFirst: mocks.updateFirst,
    deleteAll: mocks.deleteAll,
  }));

  mocks.transaction.mockImplementation(
    async (callback: (tx: { orm: typeof mocks.orm }) => unknown) =>
      callback({ orm: mocks.orm }),
  );
}

function resetModels() {
  vi.resetAllMocks();
  setupModelMocks();
}

describe("External Sales Repository", () => {
  beforeEach(() => {
    resetModels();
  });

  describe("getExternalSaleById", () => {
    it("returns null when summary does not exist", async () => {
      mocks.first.mockResolvedValueOnce(null);

      const result = await getExternalSaleById(externalSaleId);

      expect(result).toBeNull();
    });

    it("returns summary with its dealer items", async () => {
      mocks.first.mockResolvedValueOnce(summary);
      mocks.all.mockResolvedValueOnce([item]);

      const result = await getExternalSaleById(externalSaleId);

      expect(result?.summaryNumber).toBe("ESS-00001");
      expect(result?.items).toHaveLength(1);
      expect(result?.items[0].dealerName).toBe("ABC Stores");
    });
  });

  describe("createExternalSale", () => {
    it("rejects when number sequence is missing", async () => {
      mocks.first.mockResolvedValueOnce(null);

      await expect(
        createExternalSale(createInput, userId),
      ).rejects.toThrow(
        "External Sale number sequence is not configured.",
      );
    });

    it("creates summary and calculates net sale", async () => {
      mocks.first
        .mockResolvedValueOnce({
          id: "sequence-1",
          prefix: "ESS",
          currentNumber: BigInt(0),
          numberLength: 5,
        })
        .mockResolvedValueOnce(summary);

      mocks.updateFirst.mockResolvedValueOnce({ id: "sequence-1" });

      mocks.create
        .mockResolvedValueOnce(summary)
        .mockResolvedValueOnce({ ...item, netSale: "9000" });

      mocks.all.mockResolvedValueOnce([
        { ...item, netSale: "9000" },
      ]);

      const result = await createExternalSale(createInput, userId);

      expect(result?.summaryNumber).toBe("ESS-00001");

      expect(mocks.create).toHaveBeenCalledWith(
        expect.objectContaining({
          externalSaleId,
          dealerName: "ABC Stores",
          rotation: expect.anything(),
          netSale: expect.anything(),
        }),
      );
    });

    it("rejects when discount and market return exceed gross sale", async () => {
      const invalidInput = {
        ...createInput,
        items: [
          {
            ...createInput.items[0],
            grossSale: 1000,
            discount: 600,
            marketReturn: 500,
          },
        ],
      };

      await expect(
        createExternalSale(invalidInput, userId),
      ).rejects.toThrow(
        "Discount and Market Return cannot exceed Gross Sale for ABC Stores.",
      );
    });
  });

  describe("getExternalSales", () => {
    it("returns empty summaries when there is no data", async () => {
      mocks.all
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      const result = await getExternalSales({
        page: 1,
        limit: 10,
      });

      expect(result.summaries).toEqual([]);
      expect(result.pagination.total).toBe(0);
      expect(result.pagination.totalPages).toBe(0);
    });

    it("calculates totals for each summary", async () => {
      mocks.all
        .mockResolvedValueOnce([summary])
        .mockResolvedValueOnce([item]);

      const result = await getExternalSales({
        page: 1,
        limit: 10,
      });

      expect(result.summaries).toHaveLength(1);
      expect(result.summaries[0].dealerCount).toBe(1);
      expect(result.summaries[0].grossSale).toBe("10000");
      expect(result.summaries[0].netSale).toBe("9000");
      expect(result.summaries[0].creditGiven).toBe("2000");
      expect(result.summaries[0].cashCollection).toBe("5000");
      expect(result.summaries[0].chequeAmount).toBe("2000");
    });

    it("searches summaries by summary number", async () => {
      mocks.all
        .mockResolvedValueOnce([summary])
        .mockResolvedValueOnce([item]);

      const result = await getExternalSales({
        page: 1,
        limit: 10,
        search: "ESS-00001",
      });

      expect(result.summaries).toHaveLength(1);
    });

    it("filters summaries by date range", async () => {
      mocks.all
        .mockResolvedValueOnce([summary])
        .mockResolvedValueOnce([item]);

      const result = await getExternalSales({
        page: 1,
        limit: 10,
        fromDate: new Date("2026-12-29"),
        toDate: new Date("2026-12-29"),
      });

      expect(result.summaries).toHaveLength(1);
    });

    it("returns correct pagination", async () => {
      const summaries = Array.from({ length: 15 }, (_, index) => ({
        ...summary,
        id: `summary-${index}`,
        summaryNumber: `ESS-${String(index + 1).padStart(5, "0")}`,
      }));

      mocks.all
        .mockResolvedValueOnce(summaries)
        .mockResolvedValueOnce([]);

      const result = await getExternalSales({
        page: 2,
        limit: 10,
      });

      expect(result.summaries).toHaveLength(5);
      expect(result.pagination.total).toBe(15);
      expect(result.pagination.totalPages).toBe(2);
    });
  });

  describe("updateExternalSale", () => {
    it("rejects when summary does not exist", async () => {
      mocks.first.mockResolvedValueOnce(null);

      await expect(
        updateExternalSale(externalSaleId, {
          notes: "Updated",
        }),
      ).rejects.toThrow("External Sale not found.");
    });

    it("rejects when summary update fails", async () => {
      mocks.first.mockResolvedValueOnce(summary);
      mocks.updateFirst.mockResolvedValueOnce(null);

      await expect(
        updateExternalSale(externalSaleId, {
          notes: "Updated",
        }),
      ).rejects.toThrow("External Sale could not be updated.");
    });

    it("updates summary details", async () => {
      mocks.first
        .mockResolvedValueOnce(summary)
        .mockResolvedValueOnce({
          ...summary,
          notes: "Updated",
        });

      mocks.updateFirst.mockResolvedValueOnce({
        ...summary,
        notes: "Updated",
      });

      mocks.all.mockResolvedValueOnce([item]);

      const result = await updateExternalSale(externalSaleId, {
        notes: "Updated",
      });

      expect(result?.notes).toBe("Updated");
    });

    it("replaces existing dealer items when new items are provided", async () => {
      mocks.first
        .mockResolvedValueOnce(summary)
        .mockResolvedValueOnce(summary);

      mocks.updateFirst.mockResolvedValueOnce(summary);
      mocks.all
        .mockResolvedValueOnce([item])
        .mockResolvedValueOnce([item]);

      mocks.create.mockResolvedValueOnce(item);

      const result = await updateExternalSale(externalSaleId, {
        items: createInput.items,
      });

      expect(mocks.deleteAll).toHaveBeenCalled();
      expect(mocks.create).toHaveBeenCalled();
      expect(result?.items).toHaveLength(1);
    });
  });

  describe("deleteExternalSale", () => {
    it("rejects when summary does not exist", async () => {
      mocks.first.mockResolvedValueOnce(null);

      await expect(
        deleteExternalSale(externalSaleId),
      ).rejects.toThrow("External Sale not found.");
    });

    it("deletes an existing summary", async () => {
      mocks.first.mockResolvedValueOnce(summary);
      mocks.deleteAll.mockResolvedValueOnce({ id: externalSaleId });

      const result = await deleteExternalSale(externalSaleId);

      expect(result).toEqual({ id: externalSaleId });
      expect(mocks.deleteAll).toHaveBeenCalled();
    });
  });
});
