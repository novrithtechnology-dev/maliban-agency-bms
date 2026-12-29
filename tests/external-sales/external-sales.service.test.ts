
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/modules/external-sales/external-sales.repository", () => ({
  createExternalSale: vi.fn(),
  getExternalSaleById: vi.fn(),
  getExternalSales: vi.fn(),
  updateExternalSale: vi.fn(),
  deleteExternalSale: vi.fn(),
}));

import {
  createExternalSale,
  getExternalSaleById,
  getExternalSales,
  updateExternalSale,
  deleteExternalSale,
} from "@/modules/external-sales/external-sales.repository";

import {
  createExternalSaleService,
  getExternalSalesService,
  getExternalSaleByIdService,
  updateExternalSaleService,
  deleteExternalSaleService,
} from "@/modules/external-sales/external-sales.service";

const summaryId = "550e8400-e29b-41d4-a716-446655440001";
const userId = "550e8400-e29b-41d4-a716-446655440002";

const input = {
  summaryDate: new Date("2026-12-29"),
  areaName: "Deiyandara",
  routeName: "Route 01",
  notes: null,
  items: [
    {
      dealerName: "ABC Stores",
      billNumber: "BILL-001",
      grossSale: 10000,
      discount: 500,
      marketReturn: 1000,
      creditGiven: 2000,
      cashCollection: 5000,
      chequeNumber: null,
      chequeAmount: 1500,
    },
  ],
};

const summary = {
  id: "external-sale-1",
  summaryNumber: "ESS-00001",
  summaryDate: new Date("2026-12-29"),
  areaName: "Deiyandara",
  routeName: "Route 01",
  notes: null,
  createdAt: new Date("2026-12-29"),
  createdById: "user-1",
  items: [],
};

describe("External Sales Service", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("creates an external sales summary", async () => {
    vi.mocked(createExternalSale).mockResolvedValue(
      summary as Awaited<ReturnType<typeof createExternalSale>>,
    );

    const result = await createExternalSaleService(input, userId);

    expect(createExternalSale).toHaveBeenCalledWith(input, userId);
    expect(result).toEqual(summary);
  });

  it("returns external sales list", async () => {
    const list = {
      summaries: [],
      pagination: {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
      },
    };

    vi.mocked(getExternalSales).mockResolvedValue(
      list as Awaited<ReturnType<typeof getExternalSales>>,
    );

    const result = await getExternalSalesService({
      page: 1,
      limit: 10,
    });

    expect(result).toEqual(list);
  });

  it("returns summary by ID", async () => {
    vi.mocked(getExternalSaleById).mockResolvedValue(
      summary as Awaited<ReturnType<typeof getExternalSaleById>>,
    );

    const result = await getExternalSaleByIdService(summaryId);

    expect(result).toEqual(summary);
  });

  it("throws when summary does not exist", async () => {
    vi.mocked(getExternalSaleById).mockResolvedValue(null);

    await expect(
      getExternalSaleByIdService(summaryId),
    ).rejects.toThrow("External Sale not found.");
  });

  it("updates an existing summary", async () => {
    vi.mocked(getExternalSaleById).mockResolvedValue(
      summary as Awaited<ReturnType<typeof getExternalSaleById>>,
    );

    vi.mocked(updateExternalSale).mockResolvedValue(
      summary as Awaited<ReturnType<typeof updateExternalSale>>,
    );

    const update = { areaName: "Matara" };

    await updateExternalSaleService(summaryId, update);

    expect(updateExternalSale).toHaveBeenCalledWith(
      summaryId,
      update,
    );
  });

  it("does not update a missing summary", async () => {
    vi.mocked(getExternalSaleById).mockResolvedValue(null);

    await expect(
      updateExternalSaleService(summaryId, { areaName: "Matara" }),
    ).rejects.toThrow("External Sale not found.");

    expect(updateExternalSale).not.toHaveBeenCalled();
  });

  it("deletes an existing summary", async () => {
    vi.mocked(getExternalSaleById).mockResolvedValue(
      summary as Awaited<ReturnType<typeof getExternalSaleById>>,
    );

    vi.mocked(deleteExternalSale).mockResolvedValue({ id: summaryId });

    const result = await deleteExternalSaleService(summaryId);

    expect(result).toEqual({ id: summaryId });
  });

  it("does not delete a missing summary", async () => {
    vi.mocked(getExternalSaleById).mockResolvedValue(null);

    await expect(
      deleteExternalSaleService(summaryId),
    ).rejects.toThrow("External Sale not found.");

    expect(deleteExternalSale).not.toHaveBeenCalled();
  });
});
