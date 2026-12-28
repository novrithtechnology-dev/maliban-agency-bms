
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BigNumber } from "@prisma/orm-postgres/runtime";

const {
  salesRepQuery,
  summaryQuery,
  itemQuery,
  productQuery,
  unitQuery,
  caseQuery,
  sequenceQuery,
  inventoryQuery,
  stockTransactionQuery,
  transactionMock,
} = vi.hoisted(() => {
  const createQuery = () => {
    const query = {
      where: vi.fn(),
      first: vi.fn(),
      all: vi.fn(),
      create: vi.fn(),
      updateFirst: vi.fn(),
      deleteAll: vi.fn(),
    };

    query.where.mockReturnValue(query);

    query.first.mockResolvedValue(null);
    query.all.mockResolvedValue([]);
    query.create.mockResolvedValue({});
    query.updateFirst.mockResolvedValue(true);
    query.deleteAll.mockResolvedValue(true);

    return query;
  };

  const salesRep = createQuery();
  const summary = createQuery();
  const item = createQuery();
  const product = createQuery();
  const unit = createQuery();
  const productCase = createQuery();
  const sequence = createQuery();
  const inventory = createQuery();
  const stockTransaction = createQuery();

  const transaction = vi.fn(
    async (callback: (tx: any) => Promise<unknown>) => {
      return callback({
        orm: {
          public: {
            SalesRep: salesRep,
            LoadingSummary: summary,
            LoadingSummaryItem: item,
            Product: product,
            Unit: unit,
            Case: productCase,
            NumberSequence: sequence,
            Inventory: inventory,
            StockTransaction: stockTransaction,
          },
        },
      });
    },
  );

  return {
    salesRepQuery: salesRep,
    summaryQuery: summary,
    itemQuery: item,
    productQuery: product,
    unitQuery: unit,
    caseQuery: productCase,
    sequenceQuery: sequence,
    inventoryQuery: inventory,
    stockTransactionQuery: stockTransaction,
    transactionMock: transaction,
  };
});

vi.mock("@/prisma/db", () => ({
  db: {
    orm: {
      public: {
        SalesRep: salesRepQuery,
        LoadingSummary: summaryQuery,
        LoadingSummaryItem: itemQuery,
        Product: productQuery,
        Unit: unitQuery,
        Case: caseQuery,
        NumberSequence: sequenceQuery,
        Inventory: inventoryQuery,
        StockTransaction: stockTransactionQuery,
      },
    },
    transaction: transactionMock,
  },
}));

import {
  createLoadingSummary,
  getLoadingSummaryById,
  getLoadingSummaries,
  updateLoadingSummary,
  getLoadingSummaryOptions,
  getLoadingSummarySummary,
  postLoadingSummary,
} from "@/modules/loading-summary/loading-summary.repository";

import type {
  CreateLoadingSummaryInput,
  LoadingSummaryListQuery,
} from "@/modules/loading-summary/loading-summary.types";

// ============================================
// TEST DATA
// ============================================

const salesRepId = "rep-001";
const userId = "user-001";
const summaryId = "summary-001";
const productId = "product-001";

const salesRepRecord = {
  id: salesRepId,
  repName: "Test Sales Rep",
  isActive: true,
};

const productRecord = {
  id: productId,
  productName: "Test Product",
  sku: "TEST-001",
  baseUnitId: "unit-001",
  caseId: "case-001",
  unitsPerCase: new BigNumber("10"),
  sellingPrice: new BigNumber("100"),
  isActive: true,
};

const summaryRecord = {
  id: summaryId,
  summaryNumber: "LDS-00001",
  salesRepId,
  invoiceNumbers: "INV-001",
  invoiceDate: new Date("2026-12-28T10:00:00"),
  totalSalesAmount: new BigNumber("2000"),
  totalReturnAmount: new BigNumber("200"),
  netSalesAmount: new BigNumber("1800"),
  status: "DRAFT",
  remarks: null,
  createdById: userId,
};

const createInput: CreateLoadingSummaryInput = {
  salesRepId,
  invoiceNumbers: "INV-001",
  invoiceDate: new Date("2026-12-28T10:00:00"),
  remarks: "Test loading summary",
  items: [
    {
      productId,
      unitRate: 100,
      caseQuantity: 2,
      unitQuantity: 0,
      freeQuantity: 2,
      returnQuantity: 2,
      returnFreeQuantity: 1,
    },
  ],
};

const listQuery: LoadingSummaryListQuery = {
  page: 1,
  limit: 10,
  status: "all",
};

// ============================================
// MOCK RESET
// ============================================

beforeEach(() => {
  vi.clearAllMocks();

  for (const query of [
    salesRepQuery,
    summaryQuery,
    itemQuery,
    productQuery,
    unitQuery,
    caseQuery,
    sequenceQuery,
    inventoryQuery,
    stockTransactionQuery,
  ]) {
    query.where.mockReturnValue(query);
    query.first.mockReset();
    query.all.mockReset();
    query.create.mockReset();
    query.updateFirst.mockReset();
    query.deleteAll.mockReset();

    query.first.mockResolvedValue(null);
    query.all.mockResolvedValue([]);
    query.create.mockResolvedValue({});
    query.updateFirst.mockResolvedValue(true);
    query.deleteAll.mockResolvedValue(true);
  }

  transactionMock.mockImplementation(
    async (callback: (tx: any) => Promise<unknown>) => {
      return callback({
        orm: {
          public: {
            SalesRep: salesRepQuery,
            LoadingSummary: summaryQuery,
            LoadingSummaryItem: itemQuery,
            Product: productQuery,
            Unit: unitQuery,
            Case: caseQuery,
            NumberSequence: sequenceQuery,
            Inventory: inventoryQuery,
            StockTransaction: stockTransactionQuery,
          },
        },
      });
    },
  );
});

// ============================================
// CREATE LOADING SUMMARY
// ============================================

describe("createLoadingSummary", () => {
  it("rejects an inactive sales representative", async () => {
    salesRepQuery.first.mockResolvedValue({
      ...salesRepRecord,
      isActive: false,
    });

    await expect(
      createLoadingSummary(createInput, userId),
    ).rejects.toThrow(
      "Sales representative not found or inactive.",
    );

    expect(summaryQuery.create).not.toHaveBeenCalled();
  });

  it("rejects a missing sales representative", async () => {
    salesRepQuery.first.mockResolvedValue(null);

    await expect(
      createLoadingSummary(createInput, userId),
    ).rejects.toThrow(
      "Sales representative not found or inactive.",
    );
  });

  it("rejects an inactive product", async () => {
    salesRepQuery.first.mockResolvedValue(salesRepRecord);

    productQuery.first.mockResolvedValue({
      ...productRecord,
      isActive: false,
    });

    await expect(
      createLoadingSummary(createInput, userId),
    ).rejects.toThrow(
      `Product not found or inactive: ${productId}`,
    );
  });

  it("rejects a product with invalid units per case", async () => {
    salesRepQuery.first.mockResolvedValue(salesRepRecord);

    productQuery.first.mockResolvedValue({
      ...productRecord,
      unitsPerCase: new BigNumber("0"),
    });

    await expect(
      createLoadingSummary(createInput, userId),
    ).rejects.toThrow(
      "Invalid units per case for Test Product.",
    );
  });

  it("rejects return quantity greater than invoice quantity", async () => {
    salesRepQuery.first.mockResolvedValue(salesRepRecord);

    productQuery.first.mockResolvedValue(productRecord);

    const input = {
      ...createInput,
      items: [
        {
          ...createInput.items[0],
          returnQuantity: 21,
        },
      ],
    };

    await expect(
      createLoadingSummary(input, userId),
    ).rejects.toThrow(
      "Return quantity cannot exceed invoice quantity for Test Product.",
    );
  });

  it("rejects return free quantity greater than free quantity", async () => {
    salesRepQuery.first.mockResolvedValue(salesRepRecord);

    productQuery.first.mockResolvedValue(productRecord);

    const input = {
      ...createInput,
      items: [
        {
          ...createInput.items[0],
          returnFreeQuantity: 3,
        },
      ],
    };

    await expect(
      createLoadingSummary(input, userId),
    ).rejects.toThrow(
      "Return free quantity cannot exceed free quantity for Test Product.",
    );
  });

  it("rejects when loading summary number sequence is missing", async () => {
    salesRepQuery.first.mockResolvedValue(salesRepRecord);
    productQuery.first.mockResolvedValue(productRecord);
    sequenceQuery.first.mockResolvedValue(null);

    await expect(
      createLoadingSummary(createInput, userId),
    ).rejects.toThrow(
      "Loading Summary number sequence is not configured.",
    );
  });

  it("creates a loading summary with correct quantity and sales calculations", async () => {
    salesRepQuery.first
      .mockResolvedValueOnce(salesRepRecord)
      .mockResolvedValueOnce(salesRepRecord);

    productQuery.first.mockResolvedValue(productRecord);

    sequenceQuery.first.mockResolvedValue({
      id: "sequence-001",
      documentType: "LOADING_SUMMARY",
      prefix: "LDS",
      currentNumber: BigInt(0),
      numberLength: 5,
    });

    sequenceQuery.updateFirst.mockResolvedValue(true);

    summaryQuery.create.mockResolvedValue(summaryRecord);
    summaryQuery.first.mockResolvedValue(summaryRecord);

    itemQuery.create.mockResolvedValue({});
    itemQuery.all.mockResolvedValue([]);

    productQuery.all.mockResolvedValue([productRecord]);
    unitQuery.all.mockResolvedValue([
      { id: "unit-001", unitName: "Packet" },
    ]);
    caseQuery.all.mockResolvedValue([
      { id: "case-001", caseName: "Box" },
    ]);

    const result = await createLoadingSummary(
      createInput,
      userId,
    );

    expect(result).not.toBeNull();

    expect(summaryQuery.create).toHaveBeenCalledWith(
      expect.objectContaining({
        summaryNumber: "LDS-00001",
        salesRepId,
        status: "DRAFT",
        createdById: userId,

        // Invoice quantity = 2 cases × 10 = 20
        // Gross sales = 20 × 100 = 2000
        totalSalesAmount: expect.any(BigNumber),

        // Return = 2 × 100 = 200
        totalReturnAmount: expect.any(BigNumber),

        // Net sales = 2000 - 200 = 1800
        netSalesAmount: expect.any(BigNumber),
      }),
    );

    const savedSummary = summaryQuery.create.mock.calls[0][0];

    expect(Number(savedSummary.totalSalesAmount)).toBe(2000);
    expect(Number(savedSummary.totalReturnAmount)).toBe(200);
    expect(Number(savedSummary.netSalesAmount)).toBe(1800);

    expect(itemQuery.create).toHaveBeenCalledOnce();

    const savedItem = itemQuery.create.mock.calls[0][0];

    expect(Number(savedItem.invoiceQuantity)).toBe(20);
    expect(Number(savedItem.totalQuantity)).toBe(22);
    expect(Number(savedItem.netStockDeduction)).toBe(19);
    expect(Number(savedItem.netSalesQuantity)).toBe(18);
    expect(Number(savedItem.lineAmount)).toBe(1800);
  });
});

// ============================================
// GET LOADING SUMMARY BY ID
// ============================================

describe("getLoadingSummaryById", () => {
  it("returns null when loading summary does not exist", async () => {
    summaryQuery.first.mockResolvedValue(null);

    const result = await getLoadingSummaryById(summaryId);

    expect(result).toBeNull();
  });

  it("returns summary with sales rep and product details", async () => {
    summaryQuery.first.mockResolvedValue(summaryRecord);
    salesRepQuery.first.mockResolvedValue(salesRepRecord);

    itemQuery.all.mockResolvedValue([
      {
        id: "item-001",
        loadingSummaryId: summaryId,
        productId,
        unitRate: new BigNumber("100"),
        invoiceQuantity: new BigNumber("20"),
      },
    ]);

    productQuery.all.mockResolvedValue([productRecord]);

    unitQuery.all.mockResolvedValue([
      { id: "unit-001", unitName: "Packet" },
    ]);

    caseQuery.all.mockResolvedValue([
      { id: "case-001", caseName: "Box" },
    ]);

    const result = await getLoadingSummaryById(summaryId);

    expect(result).not.toBeNull();
    expect(result!.id).toBe(summaryId);
    expect(result!.salesRep?.repName).toBe("Test Sales Rep");

    expect(result!.items).toHaveLength(1);
    expect(result!.items[0].product?.productName).toBe(
      "Test Product",
    );
    expect(result!.items[0].product?.baseUnit).toBe("Packet");
    expect(result!.items[0].product?.caseName).toBe("Box");
  });
});

// ============================================
// GET LOADING SUMMARIES
// ============================================

describe("getLoadingSummaries", () => {
  it("returns an empty list when no summaries exist", async () => {
    summaryQuery.all.mockResolvedValue([]);
    salesRepQuery.all.mockResolvedValue([]);
    itemQuery.all.mockResolvedValue([]);

    const result = await getLoadingSummaries(listQuery);

    expect(result.summaries).toHaveLength(0);
    expect(result.pagination.total).toBe(0);
    expect(result.pagination.totalPages).toBe(0);
  });

  it("filters summaries by sales representative", async () => {
    summaryQuery.all.mockResolvedValue([
      summaryRecord,
      {
        ...summaryRecord,
        id: "summary-002",
        salesRepId: "rep-002",
      },
    ]);

    salesRepQuery.all.mockResolvedValue([
      salesRepRecord,
      {
        id: "rep-002",
        repName: "Other Rep",
      },
    ]);

    itemQuery.all.mockResolvedValue([]);

    const result = await getLoadingSummaries({
      ...listQuery,
      salesRepId,
    });

    expect(result.summaries).toHaveLength(1);
    expect(result.summaries[0].salesRepName).toBe(
      "Test Sales Rep",
    );
  });

  it("filters summaries by status", async () => {
    summaryQuery.all.mockResolvedValue([
      summaryRecord,
      {
        ...summaryRecord,
        id: "summary-002",
        status: "POSTED",
      },
    ]);

    salesRepQuery.all.mockResolvedValue([salesRepRecord]);
    itemQuery.all.mockResolvedValue([]);

    const result = await getLoadingSummaries({
      ...listQuery,
      status: "POSTED",
    });

    expect(result.summaries).toHaveLength(1);
    expect(result.summaries[0].status).toBe("POSTED");
  });

  it("searches by summary number", async () => {
    summaryQuery.all.mockResolvedValue([summaryRecord]);
    salesRepQuery.all.mockResolvedValue([salesRepRecord]);
    itemQuery.all.mockResolvedValue([]);

    const result = await getLoadingSummaries({
      ...listQuery,
      search: "LDS-00001",
    });

    expect(result.summaries).toHaveLength(1);
  });

  it("searches by invoice number", async () => {
    summaryQuery.all.mockResolvedValue([summaryRecord]);
    salesRepQuery.all.mockResolvedValue([salesRepRecord]);
    itemQuery.all.mockResolvedValue([]);

    const result = await getLoadingSummaries({
      ...listQuery,
      search: "INV-001",
    });

    expect(result.summaries).toHaveLength(1);
  });

  it("returns item count and pagination details", async () => {
    summaryQuery.all.mockResolvedValue([summaryRecord]);
    salesRepQuery.all.mockResolvedValue([salesRepRecord]);

    itemQuery.all.mockResolvedValue([
      { loadingSummaryId: summaryId },
      { loadingSummaryId: summaryId },
    ]);

    const result = await getLoadingSummaries(listQuery);

    expect(result.summaries[0].itemCount).toBe(2);
    expect(result.pagination.page).toBe(1);
    expect(result.pagination.limit).toBe(10);
    expect(result.pagination.total).toBe(1);
  });
});

// ============================================
// UPDATE LOADING SUMMARY
// ============================================

describe("updateLoadingSummary", () => {
  it("rejects updating a missing summary", async () => {
    summaryQuery.first.mockResolvedValue(null);

    await expect(
      updateLoadingSummary(summaryId, {
        remarks: "Updated",
      }),
    ).rejects.toThrow("Loading Summary not found.");
  });

  it("rejects updating a posted summary", async () => {
    summaryQuery.first.mockResolvedValue({
      ...summaryRecord,
      status: "POSTED",
    });

    await expect(
      updateLoadingSummary(summaryId, {
        remarks: "Updated",
      }),
    ).rejects.toThrow(
      "Only draft Loading Summaries can be updated.",
    );
  });

  it("rejects an inactive sales representative", async () => {
    summaryQuery.first.mockResolvedValue(summaryRecord);

    salesRepQuery.first.mockResolvedValue({
      ...salesRepRecord,
      isActive: false,
    });

    await expect(
      updateLoadingSummary(summaryId, {
        salesRepId: "rep-002",
      }),
    ).rejects.toThrow(
      "Sales representative not found or inactive.",
    );
  });

  it("updates a draft summary without changing its items", async () => {
    summaryQuery.first
      .mockResolvedValueOnce(summaryRecord)
      .mockResolvedValueOnce(summaryRecord);

    itemQuery.all.mockResolvedValue([
      {
        id: "item-001",
        loadingSummaryId: summaryId,
        productId,
        unitRate: new BigNumber("100"),
        netSalesQuantity: new BigNumber("18"),
        returnQuantity: new BigNumber("2"),
        lineAmount: new BigNumber("1800"),
      },
    ]);

    salesRepQuery.first.mockResolvedValue(salesRepRecord);

    summaryQuery.updateFirst.mockResolvedValue(true);

    salesRepQuery.first.mockResolvedValueOnce(salesRepRecord);

    itemQuery.all.mockResolvedValue([]);

    productQuery.all.mockResolvedValue([productRecord]);
    unitQuery.all.mockResolvedValue([]);
    caseQuery.all.mockResolvedValue([]);

    await updateLoadingSummary(summaryId, {
      remarks: "Updated remarks",
    });

    expect(summaryQuery.updateFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        remarks: "Updated remarks",
      }),
    );

    expect(itemQuery.deleteAll).not.toHaveBeenCalled();
    expect(itemQuery.create).not.toHaveBeenCalled();
  });

  it("rejects when draft status changes before update", async () => {
    summaryQuery.first.mockResolvedValue(summaryRecord);

    itemQuery.all.mockResolvedValue([]);

    summaryQuery.updateFirst.mockResolvedValue(false);

    await expect(
      updateLoadingSummary(summaryId, {
        remarks: "Updated",
      }),
    ).rejects.toThrow(
      "Loading Summary could not be updated.",
    );
  });
});

// ============================================
// LOADING SUMMARY OPTIONS
// ============================================

describe("getLoadingSummaryOptions", () => {
  it("returns only active sales reps and products", async () => {
    salesRepQuery.all.mockResolvedValue([
      salesRepRecord,
      {
        id: "rep-002",
        repName: "Inactive Rep",
        isActive: false,
      },
    ]);

    productQuery.all.mockResolvedValue([
      productRecord,
      {
        ...productRecord,
        id: "product-002",
        isActive: false,
      },
    ]);

    unitQuery.all.mockResolvedValue([
      { id: "unit-001", unitName: "Packet" },
    ]);

    caseQuery.all.mockResolvedValue([
      { id: "case-001", caseName: "Box" },
    ]);

    const result = await getLoadingSummaryOptions();

    expect(result.salesReps).toHaveLength(1);
    expect(result.products).toHaveLength(1);

    expect(result.salesReps[0].repName).toBe(
      "Test Sales Rep",
    );

    expect(result.products[0].productName).toBe(
      "Test Product",
    );

    expect(result.products[0].baseUnit).toBe("Packet");
    expect(result.products[0].caseName).toBe("Box");
  });
});

// ============================================
// LOADING SUMMARY DASHBOARD SUMMARY
// ============================================

describe("getLoadingSummarySummary", () => {
  it("calculates totals using posted summaries only", async () => {
    summaryQuery.all.mockResolvedValue([
      {
        ...summaryRecord,
        status: "POSTED",
      },
      {
        ...summaryRecord,
        id: "summary-002",
        totalSalesAmount: new BigNumber("1000"),
        totalReturnAmount: new BigNumber("100"),
        netSalesAmount: new BigNumber("900"),
        status: "DRAFT",
      },
    ]);

    const result = await getLoadingSummarySummary("allTime")

    expect(result.totalSummaries).toBe(2);
    expect(result.draftSummaries).toBe(1);
    expect(result.postedSummaries).toBe(1);

    expect(Number(result.totalSalesAmount)).toBe(2000);
    expect(Number(result.totalReturnAmount)).toBe(200);
    expect(Number(result.netSalesAmount)).toBe(1800);
  });

  it("returns zero totals when no summaries exist", async () => {
    summaryQuery.all.mockResolvedValue([]);

    const result = await getLoadingSummarySummary("allTime")

    expect(result.totalSummaries).toBe(0);
    expect(result.draftSummaries).toBe(0);
    expect(result.postedSummaries).toBe(0);

    expect(Number(result.totalSalesAmount)).toBe(0);
    expect(Number(result.totalReturnAmount)).toBe(0);
    expect(Number(result.netSalesAmount)).toBe(0);
  });
});

// ============================================
// POST LOADING SUMMARY
// ============================================

describe("postLoadingSummary", () => {
  const loadingItem = {
    id: "item-001",
    loadingSummaryId: summaryId,
    productId,
    netStockDeduction: new BigNumber("19"),
  };

  const inventoryRecord = {
    id: "inventory-001",
    productId,
    quantity: new BigNumber("100"),
    averageCost: new BigNumber("50"),
    stockValue: new BigNumber("5000"),
  };

  it("rejects posting a missing summary", async () => {
    summaryQuery.first.mockResolvedValue(null);

    await expect(
      postLoadingSummary(summaryId, userId),
    ).rejects.toThrow("Loading Summary not found.");
  });

  it("rejects posting a summary that is not a draft", async () => {
    summaryQuery.first.mockResolvedValue({
      ...summaryRecord,
      status: "POSTED",
    });

    await expect(
      postLoadingSummary(summaryId, userId),
    ).rejects.toThrow(
      "Only draft Loading Summaries can be posted.",
    );
  });

  it("rejects posting a summary without items", async () => {
    summaryQuery.first.mockResolvedValue(summaryRecord);
    itemQuery.all.mockResolvedValue([]);

    await expect(
      postLoadingSummary(summaryId, userId),
    ).rejects.toThrow(
      "Cannot post a Loading Summary without items.",
    );
  });

  it("rejects posting when inventory does not exist", async () => {
    summaryQuery.first.mockResolvedValue(summaryRecord);
    itemQuery.all.mockResolvedValue([loadingItem]);
    inventoryQuery.first.mockResolvedValue(null);

    await expect(
      postLoadingSummary(summaryId, userId),
    ).rejects.toThrow(
      `Insufficient stock for product ${productId}.`,
    );
  });

  it("rejects posting when inventory is insufficient", async () => {
    summaryQuery.first.mockResolvedValue(summaryRecord);
    itemQuery.all.mockResolvedValue([loadingItem]);

    inventoryQuery.first.mockResolvedValue({
      ...inventoryRecord,
      quantity: new BigNumber("10"),
    });

    await expect(
      postLoadingSummary(summaryId, userId),
    ).rejects.toThrow(
      `Insufficient stock for product ${productId}. Available: 10, required: 19.`,
    );
  });

  it("rejects posting when inventory changes concurrently", async () => {
    summaryQuery.first.mockResolvedValue(summaryRecord);
    itemQuery.all.mockResolvedValue([loadingItem]);
    inventoryQuery.first.mockResolvedValue(inventoryRecord);

    inventoryQuery.updateFirst.mockResolvedValue(false);

    await expect(
      postLoadingSummary(summaryId, userId),
    ).rejects.toThrow(
      `Inventory changed while posting product ${productId}. Please retry.`,
    );

    expect(stockTransactionQuery.create).not.toHaveBeenCalled();
  });

  it("deducts inventory and creates a stock transaction", async () => {
    summaryQuery.first.mockResolvedValue(summaryRecord);
    itemQuery.all.mockResolvedValue([loadingItem]);

    inventoryQuery.first.mockResolvedValue(inventoryRecord);
    inventoryQuery.updateFirst.mockResolvedValue(true);

    summaryQuery.updateFirst.mockResolvedValue(true);

    const result = await postLoadingSummary(
      summaryId,
      userId,
    );

    expect(result.status).toBe("POSTED");

    expect(inventoryQuery.updateFirst).toHaveBeenCalledWith({
      quantity: expect.any(BigNumber),
      stockValue: expect.any(BigNumber),
    });

    const updatedInventory =
      inventoryQuery.updateFirst.mock.calls[0][0];

    expect(Number(updatedInventory.quantity)).toBe(81);
    expect(Number(updatedInventory.stockValue)).toBe(4050);

    expect(stockTransactionQuery.create).toHaveBeenCalledWith(
      expect.objectContaining({
        productId,
        transactionType: "LOADING_SUMMARY",
        referenceType: "LOADING_SUMMARY",
        referenceId: summaryId,
        quantityIn: expect.any(BigNumber),
        quantityOut: expect.any(BigNumber),
        unitCost: expect.any(BigNumber),
        totalCost: expect.any(BigNumber),
        balanceAfter: expect.any(BigNumber),
        createdById: userId,
      }),
    );

    const stockTransaction =
      stockTransactionQuery.create.mock.calls[0][0];

    expect(Number(stockTransaction.quantityOut)).toBe(19);
    expect(Number(stockTransaction.totalCost)).toBe(950);
    expect(Number(stockTransaction.balanceAfter)).toBe(81);

    expect(summaryQuery.updateFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "POSTED",
        postedById: userId,
        postedAt: expect.any(Date),
      }),
    );
  });

  it("does not create stock transaction when deduction is zero", async () => {
    summaryQuery.first.mockResolvedValue(summaryRecord);

    itemQuery.all.mockResolvedValue([
      {
        ...loadingItem,
        netStockDeduction: new BigNumber("0"),
      },
    ]);

    summaryQuery.updateFirst.mockResolvedValue(true);

    const result = await postLoadingSummary(
      summaryId,
      userId,
    );

    expect(result.status).toBe("POSTED");
    expect(inventoryQuery.first).not.toHaveBeenCalled();
    expect(stockTransactionQuery.create).not.toHaveBeenCalled();
  });

  it("rejects when summary status changes before posting", async () => {
    summaryQuery.first.mockResolvedValue(summaryRecord);
    itemQuery.all.mockResolvedValue([loadingItem]);
    inventoryQuery.first.mockResolvedValue(inventoryRecord);
    inventoryQuery.updateFirst.mockResolvedValue(true);

    summaryQuery.updateFirst.mockResolvedValue(false);

    await expect(
      postLoadingSummary(summaryId, userId),
    ).rejects.toThrow(
      "Loading Summary could not be posted.",
    );
  });
});
