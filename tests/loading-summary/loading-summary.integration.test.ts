
import { randomUUID } from "node:crypto";

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";

import { db } from "@/prisma/db";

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
} from "@/modules/loading-summary/loading-summary.types";

import { BigNumber } from "@prisma/orm-postgres/runtime";

// =====================================================
// TEST FIXTURES
// =====================================================

type TestFixture = {
  roleId: string;
  userId: string;
  categoryId: string;
  unitId: string;
  caseId: string;
  salesRepId: string;
  productId: string;
  secondProductId: string;
  sequenceId: string;
  sequenceCreated: boolean;
  summaryIds: string[];
};

let fixture: TestFixture;

const testPrefix = () =>
  randomUUID().replaceAll("-", "").slice(0, 12);

function createLoadingSummaryInput(
  salesRepId: string,
  productId: string,
  secondProductId?: string,
): CreateLoadingSummaryInput {
  const items = [
    {
      productId,
      unitRate: 100,
      caseQuantity: 2,
      unitQuantity: 5,
      freeQuantity: 2,
      returnQuantity: 0,
      returnFreeQuantity: 0,
    },
  ];

  if (secondProductId) {
    items.push({
      productId: secondProductId,
      unitRate: 200,
      caseQuantity: 1,
      unitQuantity: 0,
      freeQuantity: 0,
      returnQuantity: 0,
      returnFreeQuantity: 0,
    });
  }

  return {
    salesRepId,
    invoiceNumbers: `INV-${testPrefix()}`,
    invoiceDate: new Date("2026-12-28T10:00:00"),
    remarks: "Integration test Loading Summary",
    items,
  };
}

// =====================================================
// DATABASE FIXTURE CREATION
// =====================================================

async function createTestFixtures(): Promise<TestFixture> {
  const suffix = testPrefix();

  const role = await db.orm.public.Role.create({
    name: `TEST_ROLE_${suffix}`,
    description: "Loading Summary integration test role",
  });

  const user = await db.orm.public.User.create({
    username: `test_user_${suffix}`,
    email: `test_${suffix}@example.com`,
    passwordHash: "integration-test-hash",
    fullName: "Integration Test User",
    roleId: role.id,
    isActive: true,
  });

  const category = await db.orm.public.Category.create({
    categoryName: `TEST_CATEGORY_${suffix}`,
    description: "Loading Summary integration test category",
    isActive: true,
    createdById: user.id,
  });

  const unit = await db.orm.public.Unit.create({
    unitName: `Test Packet ${suffix}`,
    unitCode: `TP_${suffix}`,
    isActive: true,
  });

  const caseItem = await db.orm.public.Case.create({
    caseName: `Test Box ${suffix}`,
    caseCode: `TB_${suffix}`,
    isActive: true,
  });

  const salesRep = await db.orm.public.SalesRep.create({
    repName: `Test Sales Rep ${suffix}`,
    isActive: true,
  });

  const product = await db.orm.public.Product.create({
    productName: `Test Product ${suffix}`,
    sku: `SKU_${suffix}`,
    categoryId: category.id,
    baseUnitId: unit.id,
    caseId: caseItem.id,
    unitsPerCase: new BigNumber("10"),
    minimumStock: new BigNumber("5"),
    sellingPrice: new BigNumber("150"),
    isActive: true,
    createdById: user.id,
  });

  const secondProduct = await db.orm.public.Product.create({
    productName: `Test Product Two ${suffix}`,
    sku: `SKU2_${suffix}`,
    categoryId: category.id,
    baseUnitId: unit.id,
    caseId: caseItem.id,
    unitsPerCase: new BigNumber("10"),
    minimumStock: new BigNumber("5"),
    sellingPrice: new BigNumber("200"),
    isActive: true,
    createdById: user.id,
  });

  // Reuse existing LOADING_SUMMARY sequence.

  let sequence = await db.orm.public.NumberSequence
    .where({
      documentType: "LOADING_SUMMARY",
    })
    .first();

  let sequenceCreated = false;

  if (!sequence) {
    sequence = await db.orm.public.NumberSequence.create({
      documentType: "LOADING_SUMMARY",
      prefix: "LDS",
      currentNumber: BigInt(0),
      numberLength: 5,
    });

    sequenceCreated = true;
  }

  return {
    roleId: role.id,
    userId: user.id,
    categoryId: category.id,
    unitId: unit.id,
    caseId: caseItem.id,
    salesRepId: salesRep.id,
    productId: product.id,
    secondProductId: secondProduct.id,
    sequenceId: sequence.id,
    sequenceCreated,
    summaryIds: [],
  };
}

// =====================================================
// DATABASE CLEANUP
// =====================================================

async function cleanupTestFixtures(): Promise<void> {
  if (!fixture) return;

  for (const summaryId of fixture.summaryIds) {
    await db.orm.public.StockTransaction
      .where({
        referenceType: "LOADING_SUMMARY",
        referenceId: summaryId,
      })
      .deleteAll();

    await db.orm.public.LoadingSummaryItem
      .where({
        loadingSummaryId: summaryId,
      })
      .deleteAll();

    await db.orm.public.LoadingSummary
      .where({
        id: summaryId,
      })
      .deleteAll();
  }

  await db.orm.public.Inventory
    .where({
      productId: fixture.productId,
    })
    .deleteAll();

  await db.orm.public.Inventory
    .where({
      productId: fixture.secondProductId,
    })
    .deleteAll();

  await db.orm.public.Product
    .where({
      id: fixture.productId,
    })
    .deleteAll();

  await db.orm.public.Product
    .where({
      id: fixture.secondProductId,
    })
    .deleteAll();

  await db.orm.public.SalesRep
    .where({
      id: fixture.salesRepId,
    })
    .deleteAll();

  await db.orm.public.Category
    .where({
      id: fixture.categoryId,
    })
    .deleteAll();

  await db.orm.public.Unit
    .where({
      id: fixture.unitId,
    })
    .deleteAll();

  await db.orm.public.Case
    .where({
      id: fixture.caseId,
    })
    .deleteAll();

  await db.orm.public.User
    .where({
      id: fixture.userId,
    })
    .deleteAll();

  await db.orm.public.Role
    .where({
      id: fixture.roleId,
    })
    .deleteAll();

  // Remove sequence only when this test created it.

  if (fixture.sequenceCreated) {
    await db.orm.public.NumberSequence
      .where({
        id: fixture.sequenceId,
      })
      .deleteAll();
  }
}

// =====================================================
// TEST LIFECYCLE
// =====================================================

beforeEach(async () => {
  fixture = await createTestFixtures();
});

afterEach(async () => {
  await cleanupTestFixtures();
});

// =====================================================
// LOADING SUMMARY CREATION
// =====================================================

describe("Loading Summary Integration - Create", () => {
  it("creates a Loading Summary with items", async () => {
    const input = createLoadingSummaryInput(
      fixture.salesRepId,
      fixture.productId,
    );

    const result = await createLoadingSummary(
      input,
      fixture.userId,
    );

    fixture.summaryIds.push(result!.id);

    expect(result).not.toBeNull();
    expect(result!.summaryNumber).toMatch(/^[A-Z]+-\d{5}$/);
    expect(result!.status).toBe("DRAFT");

    expect(result!.salesRepId).toBe(fixture.salesRepId);
    expect(result!.items).toHaveLength(1);

    expect(Number(result!.items[0].invoiceQuantity)).toBe(25);
    expect(Number(result!.items[0].totalQuantity)).toBe(27);

    // Draft must not change inventory.

    const inventory = await db.orm.public.Inventory
      .where({
        productId: fixture.productId,
      })
      .first();

    expect(inventory).toBeNull();
  });

  it("generates unique Loading Summary numbers", async () => {
    const first = await createLoadingSummary(
      createLoadingSummaryInput(
        fixture.salesRepId,
        fixture.productId,
      ),
      fixture.userId,
    );

    fixture.summaryIds.push(first!.id);

    const second = await createLoadingSummary(
      createLoadingSummaryInput(
        fixture.salesRepId,
        fixture.secondProductId,
      ),
      fixture.userId,
    );

    fixture.summaryIds.push(second!.id);

    expect(first!.summaryNumber).not.toBe(
      second!.summaryNumber,
    );
  });

  it("rejects an inactive sales representative", async () => {
    await db.orm.public.SalesRep
      .where({
        id: fixture.salesRepId,
      })
      .updateFirst({
        isActive: false,
      });

    await expect(
      createLoadingSummary(
        createLoadingSummaryInput(
          fixture.salesRepId,
          fixture.productId,
        ),
        fixture.userId,
      ),
    ).rejects.toThrow(
      "Sales representative not found or inactive.",
    );
  });

  it("rejects an inactive product", async () => {
    await db.orm.public.Product
      .where({
        id: fixture.productId,
      })
      .updateFirst({
        isActive: false,
      });

    await expect(
      createLoadingSummary(
        createLoadingSummaryInput(
          fixture.salesRepId,
          fixture.productId,
        ),
        fixture.userId,
      ),
    ).rejects.toThrow(
      "Product not found or inactive",
    );
  });
});

// =====================================================
// LOADING SUMMARY RETRIEVAL
// =====================================================

describe("Loading Summary Integration - Retrieval", () => {
  it("retrieves summary with sales rep and product details", async () => {
    const created = await createLoadingSummary(
      createLoadingSummaryInput(
        fixture.salesRepId,
        fixture.productId,
      ),
      fixture.userId,
    );

    fixture.summaryIds.push(created!.id);

    const result = await getLoadingSummaryById(
      created!.id,
    );

    expect(result).not.toBeNull();

    expect(result!.id).toBe(created!.id);
    expect(result!.salesRep?.id).toBe(fixture.salesRepId);

    expect(result!.salesRep?.repName).toContain(
      "Test Sales Rep",
    );

    expect(result!.items).toHaveLength(1);

    expect(result!.items[0].product?.id).toBe(
      fixture.productId,
    );

    expect(result!.items[0].product?.baseUnit).toContain(
      "Test Packet",
    );
  });

  it("returns null for an unknown Loading Summary", async () => {
    const result = await getLoadingSummaryById(
      randomUUID(),
    );

    expect(result).toBeNull();
  });
});

// =====================================================
// LOADING SUMMARY LIST
// =====================================================

describe("Loading Summary Integration - List", () => {
  it("returns summaries with pagination", async () => {
    const created = await createLoadingSummary(
      createLoadingSummaryInput(
        fixture.salesRepId,
        fixture.productId,
      ),
      fixture.userId,
    );

    fixture.summaryIds.push(created!.id);

    const result = await getLoadingSummaries({
      page: 1,
      limit: 10,
      status: "DRAFT",
    });

    expect(
      result.summaries.some(
        (item) => item.id === created!.id,
      ),
    ).toBe(true);

    expect(result.pagination.page).toBe(1);
    expect(result.pagination.limit).toBe(10);
  });

  it("filters summaries by sales representative", async () => {
    const created = await createLoadingSummary(
      createLoadingSummaryInput(
        fixture.salesRepId,
        fixture.productId,
      ),
      fixture.userId,
    );

    fixture.summaryIds.push(created!.id);

    const result = await getLoadingSummaries({
      page: 1,
      limit: 10,
      salesRepId: fixture.salesRepId,
      status: "all",
    });

    expect(
      result.summaries.some(
        (item) => item.id === created!.id,
      ),
    ).toBe(true);
  });

  it("searches by invoice number", async () => {
    const input = createLoadingSummaryInput(
      fixture.salesRepId,
      fixture.productId,
    );

    input.invoiceNumbers = `SEARCH-${testPrefix()}`;

    const created = await createLoadingSummary(
      input,
      fixture.userId,
    );

    fixture.summaryIds.push(created!.id);

    const result = await getLoadingSummaries({
      page: 1,
      limit: 10,
      search: input.invoiceNumbers,
      status: "all",
    });

    expect(
      result.summaries.some(
        (item) => item.id === created!.id,
      ),
    ).toBe(true);
  });
});

// =====================================================
// LOADING SUMMARY UPDATE
// =====================================================

describe("Loading Summary Integration - Update", () => {
  it("updates a draft Loading Summary", async () => {
    const created = await createLoadingSummary(
      createLoadingSummaryInput(
        fixture.salesRepId,
        fixture.productId,
      ),
      fixture.userId,
    );

    fixture.summaryIds.push(created!.id);

    const result = await updateLoadingSummary(
      created!.id,
      {
        invoiceNumbers: "UPDATED-INV-001",
        remarks: "Updated integration test summary",
      },
    );

    expect(result!.invoiceNumbers).toBe(
      "UPDATED-INV-001",
    );

    expect(result!.remarks).toBe(
      "Updated integration test summary",
    );

    expect(result!.status).toBe("DRAFT");
  });

  it("updates Loading Summary items and return quantities", async () => {
    const created = await createLoadingSummary(
      createLoadingSummaryInput(
        fixture.salesRepId,
        fixture.productId,
      ),
      fixture.userId,
    );

    fixture.summaryIds.push(created!.id);

    const result = await updateLoadingSummary(
      created!.id,
      {
        items: [
          {
            productId: fixture.productId,
            unitRate: 100,
            caseQuantity: 2,
            unitQuantity: 5,
            freeQuantity: 2,
            returnQuantity: 3,
            returnFreeQuantity: 1,
          },
        ],
      },
    );

    expect(result!.items).toHaveLength(1);

    // Invoice quantity = 2 * 10 + 5 = 25
    expect(
      Number(result!.items[0].invoiceQuantity),
    ).toBe(25);

    // Total loaded = 25 + 2 = 27
    expect(
      Number(result!.items[0].totalQuantity),
    ).toBe(27);

    // Net stock deduction = 27 - 3 - 1 = 23
    expect(
      Number(result!.items[0].netStockDeduction),
    ).toBe(23);

    // Net sales quantity = 25 - 3 = 22
    expect(
      Number(result!.items[0].netSalesQuantity),
    ).toBe(22);

    // Return free does not reduce sales amount.
    expect(
      Number(result!.items[0].lineAmount),
    ).toBe(2200);
  });

  it("rejects updating a posted Loading Summary", async () => {
    const created = await createLoadingSummary(
      createLoadingSummaryInput(
        fixture.salesRepId,
        fixture.productId,
      ),
      fixture.userId,
    );

    fixture.summaryIds.push(created!.id);

    await db.orm.public.Inventory.create({
      productId: fixture.productId,
      quantity: new BigNumber("100"),
      averageCost: new BigNumber("80"),
      stockValue: new BigNumber("8000"),
    });

    await postLoadingSummary(
      created!.id,
      fixture.userId,
    );

    await expect(
      updateLoadingSummary(created!.id, {
        remarks: "Should not update",
      }),
    ).rejects.toThrow(
      "Only draft Loading Summaries can be updated.",
    );
  });

  it("rejects updating a missing Loading Summary", async () => {
    await expect(
      updateLoadingSummary(randomUUID(), {
        remarks: "Missing summary",
      }),
    ).rejects.toThrow(
      "Loading Summary not found.",
    );
  });
});

// =====================================================
// LOADING SUMMARY OPTIONS
// =====================================================

describe("Loading Summary Integration - Options", () => {
  it("returns active sales representatives and products", async () => {
    const result = await getLoadingSummaryOptions();

    expect(
      result.salesReps.some(
        (rep) => rep.id === fixture.salesRepId,
      ),
    ).toBe(true);

    expect(
      result.products.some(
        (product) => product.id === fixture.productId,
      ),
    ).toBe(true);
  });

  it("does not return inactive sales representatives or products", async () => {
    await db.orm.public.SalesRep
      .where({
        id: fixture.salesRepId,
      })
      .updateFirst({
        isActive: false,
      });

    await db.orm.public.Product
      .where({
        id: fixture.productId,
      })
      .updateFirst({
        isActive: false,
      });

    const result = await getLoadingSummaryOptions();

    expect(
      result.salesReps.some(
        (rep) => rep.id === fixture.salesRepId,
      ),
    ).toBe(false);

    expect(
      result.products.some(
        (product) => product.id === fixture.productId,
      ),
    ).toBe(false);
  });
});

// =====================================================
// LOADING SUMMARY DASHBOARD
// =====================================================

describe("Loading Summary Integration - Summary", () => {
  it("includes draft summaries in total summary count", async () => {
    const created = await createLoadingSummary(
      createLoadingSummaryInput(
        fixture.salesRepId,
        fixture.productId,
      ),
      fixture.userId,
    );

    fixture.summaryIds.push(created!.id);

    const summary = await getLoadingSummarySummary("allTime")

    expect(summary.totalSummaries).toBeGreaterThanOrEqual(1);
    expect(summary.draftSummaries).toBeGreaterThanOrEqual(1);
  });

  it("includes posted summary values in dashboard totals", async () => {
    const created = await createLoadingSummary(
      createLoadingSummaryInput(
        fixture.salesRepId,
        fixture.productId,
      ),
      fixture.userId,
    );

    fixture.summaryIds.push(created!.id);

    await db.orm.public.Inventory.create({
      productId: fixture.productId,
      quantity: new BigNumber("100"),
      averageCost: new BigNumber("80"),
      stockValue: new BigNumber("8000"),
    });

    await postLoadingSummary(
      created!.id,
      fixture.userId,
    );

    const summary = await getLoadingSummarySummary("allTime")

    expect(summary.postedSummaries).toBeGreaterThanOrEqual(1);
    expect(Number(summary.netSalesAmount)).toBeGreaterThan(0);
  });
});

// =====================================================
// LOADING SUMMARY POSTING
// =====================================================

describe("Loading Summary Integration - Posting", () => {
  it("posts a summary and deducts inventory correctly", async () => {
    const created = await createLoadingSummary(
      createLoadingSummaryInput(
        fixture.salesRepId,
        fixture.productId,
      ),
      fixture.userId,
    );

    fixture.summaryIds.push(created!.id);

    await db.orm.public.Inventory.create({
      productId: fixture.productId,
      quantity: new BigNumber("100"),
      averageCost: new BigNumber("80"),
      stockValue: new BigNumber("8000"),
    });

    // Update returns before posting.

    await updateLoadingSummary(
      created!.id,
      {
        items: [
          {
            productId: fixture.productId,
            unitRate: 100,
            caseQuantity: 2,
            unitQuantity: 5,
            freeQuantity: 2,
            returnQuantity: 3,
            returnFreeQuantity: 1,
          },
        ],
      },
    );

    const result = await postLoadingSummary(
      created!.id,
      fixture.userId,
    );

    expect(result.status).toBe("POSTED");

    const inventory = await db.orm.public.Inventory
      .where({
        productId: fixture.productId,
      })
      .first();

    expect(inventory).not.toBeNull();

    // Net stock deduction = 27 - 3 - 1 = 23
    expect(Number(inventory!.quantity)).toBe(77);

    // 8000 - (23 * 80) = 6160
    expect(Number(inventory!.stockValue)).toBe(6160);

    expect(Number(inventory!.averageCost)).toBe(80);

    const transactions = await db.orm.public.StockTransaction
      .where({
        referenceType: "LOADING_SUMMARY",
        referenceId: created!.id,
      })
      .all();

    expect(transactions).toHaveLength(1);

    expect(transactions[0].transactionType).toBe(
      "LOADING_SUMMARY",
    );

    expect(Number(transactions[0].quantityOut)).toBe(23);
    expect(Number(transactions[0].quantityIn)).toBe(0);
    expect(Number(transactions[0].totalCost)).toBe(1840);
    expect(Number(transactions[0].balanceAfter)).toBe(77);
  });

  it("does not allow duplicate posting", async () => {
    const created = await createLoadingSummary(
      createLoadingSummaryInput(
        fixture.salesRepId,
        fixture.productId,
      ),
      fixture.userId,
    );

    fixture.summaryIds.push(created!.id);

    await db.orm.public.Inventory.create({
      productId: fixture.productId,
      quantity: new BigNumber("100"),
      averageCost: new BigNumber("80"),
      stockValue: new BigNumber("8000"),
    });

    await postLoadingSummary(
      created!.id,
      fixture.userId,
    );

    await expect(
      postLoadingSummary(
        created!.id,
        fixture.userId,
      ),
    ).rejects.toThrow(
      "Only draft Loading Summaries can be posted.",
    );

    const transactions = await db.orm.public.StockTransaction
      .where({
        referenceType: "LOADING_SUMMARY",
        referenceId: created!.id,
      })
      .all();

    expect(transactions).toHaveLength(1);

    const inventory = await db.orm.public.Inventory
      .where({
        productId: fixture.productId,
      })
      .first();

    expect(Number(inventory!.quantity)).toBe(73);
  });

  it("rejects posting when inventory is insufficient", async () => {
    const created = await createLoadingSummary(
      createLoadingSummaryInput(
        fixture.salesRepId,
        fixture.productId,
      ),
      fixture.userId,
    );

    fixture.summaryIds.push(created!.id);

    await db.orm.public.Inventory.create({
      productId: fixture.productId,
      quantity: new BigNumber("10"),
      averageCost: new BigNumber("80"),
      stockValue: new BigNumber("800"),
    });

    await expect(
      postLoadingSummary(
        created!.id,
        fixture.userId,
      ),
    ).rejects.toThrow("Insufficient stock");

    const inventory = await db.orm.public.Inventory
      .where({
        productId: fixture.productId,
      })
      .first();

    expect(Number(inventory!.quantity)).toBe(10);

    const summary = await db.orm.public.LoadingSummary
      .where({
        id: created!.id,
      })
      .first();

    expect(summary!.status).toBe("DRAFT");

    const transactions = await db.orm.public.StockTransaction
      .where({
        referenceType: "LOADING_SUMMARY",
        referenceId: created!.id,
      })
      .all();

    expect(transactions).toHaveLength(0);
  });

  it("rejects posting a missing Loading Summary", async () => {
    await expect(
      postLoadingSummary(
        randomUUID(),
        fixture.userId,
      ),
    ).rejects.toThrow(
      "Loading Summary not found.",
    );
  });

  it("rolls back inventory changes when a later item fails", async () => {
    const created = await createLoadingSummary(
      createLoadingSummaryInput(
        fixture.salesRepId,
        fixture.productId,
        fixture.secondProductId,
      ),
      fixture.userId,
    );

    fixture.summaryIds.push(created!.id);

    // Only first product has inventory.
    // Second product will fail during posting.

    await db.orm.public.Inventory.create({
      productId: fixture.productId,
      quantity: new BigNumber("100"),
      averageCost: new BigNumber("80"),
      stockValue: new BigNumber("8000"),
    });

    await expect(
      postLoadingSummary(
        created!.id,
        fixture.userId,
      ),
    ).rejects.toThrow("Insufficient stock");

    // First product inventory must be rolled back.

    const inventory = await db.orm.public.Inventory
      .where({
        productId: fixture.productId,
      })
      .first();

    expect(Number(inventory!.quantity)).toBe(100);
    expect(Number(inventory!.stockValue)).toBe(8000);

    // Summary must remain a draft.

    const summary = await db.orm.public.LoadingSummary
      .where({
        id: created!.id,
      })
      .first();

    expect(summary!.status).toBe("DRAFT");

    // No stock transactions should remain.

    const transactions = await db.orm.public.StockTransaction
      .where({
        referenceType: "LOADING_SUMMARY",
        referenceId: created!.id,
      })
      .all();

    expect(transactions).toHaveLength(0);
  });
});
