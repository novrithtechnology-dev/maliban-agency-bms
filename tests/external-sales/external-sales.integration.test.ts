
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
  createExternalSale,
  getExternalSaleById,
  getExternalSales,
  updateExternalSale,
  deleteExternalSale,
} from "@/modules/external-sales/external-sales.repository";

import type {
  CreateExternalSaleInput,
} from "@/modules/external-sales/external-sales.types";

// =====================================================
// TEST FIXTURES
// =====================================================

type TestFixture = {
  roleId: string;
  userId: string;
  sequenceId: string;
  sequenceCreated: boolean;
  externalSaleIds: string[];
};

let fixture: TestFixture;

const testPrefix = () =>
  randomUUID().replaceAll("-", "").slice(0, 12);

function createExternalSaleInput(): CreateExternalSaleInput {
  return {
    summaryDate: new Date("2026-12-28T10:00:00"),
    areaName: `Test Area ${testPrefix()}`,
    routeName: `Test Route ${testPrefix()}`,
    notes: "External Sales integration test",
    items: [
      {
        dealerName: "Test Dealer One",
        billNumber: "BILL-001",
        grossSale: 10000,
        discount: 500,
        marketReturn: 300,
        creditGiven: 1000,
        cashCollection: 5000,
        chequeNumber: "CHQ-001",
        chequeAmount: 3200,
      },
    ],
  };
}

// =====================================================
// DATABASE FIXTURE CREATION
// =====================================================

async function createTestFixtures(): Promise<TestFixture> {
  const suffix = testPrefix();

  const role = await db.orm.public.Role.create({
    name: `TEST_ROLE_${suffix}`,
    description: "External Sales integration test role",
  });

  const user = await db.orm.public.User.create({
    username: `test_user_${suffix}`,
    email: `test_${suffix}@example.com`,
    passwordHash: "integration-test-hash",
    fullName: "External Sales Integration Test User",
    roleId: role.id,
    isActive: true,
  });

  let sequence = await db.orm.public.NumberSequence
    .where({ documentType: "EXTERNAL_SALE" })
    .first();

  let sequenceCreated = false;

  if (!sequence) {
    sequence = await db.orm.public.NumberSequence.create({
      documentType: "EXTERNAL_SALE",
      prefix: "ESS",
      currentNumber: BigInt(0),
      numberLength: 5,
    });

    sequenceCreated = true;
  }

  return {
    roleId: role.id,
    userId: user.id,
    sequenceId: sequence.id,
    sequenceCreated,
    externalSaleIds: [],
  };
}

// =====================================================
// DATABASE CLEANUP
// =====================================================

async function cleanupTestFixtures(): Promise<void> {
  if (!fixture) return;

  for (const id of fixture.externalSaleIds) {
    await db.orm.public.ExternalSaleItem
      .where({ externalSaleId: id })
      .deleteAll();

    await db.orm.public.ExternalSale
      .where({ id })
      .deleteAll();
  }

  if (fixture.sequenceCreated) {
    await db.orm.public.NumberSequence
      .where({ id: fixture.sequenceId })
      .deleteAll();
  }

  await db.orm.public.User
    .where({ id: fixture.userId })
    .deleteAll();

  await db.orm.public.Role
    .where({ id: fixture.roleId })
    .deleteAll();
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
// EXTERNAL SALES CREATION
// =====================================================

describe("External Sales Integration - Create", () => {
  it("creates an External Sale with dealer items", async () => {
    const input = createExternalSaleInput();

    const result = await createExternalSale(
      input,
      fixture.userId,
    );

    fixture.externalSaleIds.push(result!.id);

    expect(result).not.toBeNull();
    expect(result!.id).toBeDefined();
    expect(result!.summaryNumber).toMatch(/^ESS-\d{5}$/);
    expect(result!.createdById).toBe(fixture.userId);

    expect(result!.areaName).toBe(input.areaName);
    expect(result!.routeName).toBe(input.routeName);
    expect(result!.items).toHaveLength(1);

    const item = result!.items[0];

    expect(item.dealerName).toBe("Test Dealer One");
    expect(item.billNumber).toBe("BILL-001");

    // Net Sale = 10000 - 500 - 300 = 9200
    expect(Number(item.netSale)).toBe(9200);

    expect(Number(item.grossSale)).toBe(10000);
    expect(Number(item.discount)).toBe(500);
    expect(Number(item.marketReturn)).toBe(300);

    expect(Number(item.creditGiven)).toBe(1000);
    expect(Number(item.cashCollection)).toBe(5000);
    expect(Number(item.chequeAmount)).toBe(3200);

    // Rotation must always be zero.
    expect(Number(item.rotation)).toBe(0);
  });

  it("generates unique External Sale numbers", async () => {
    const first = await createExternalSale(
      createExternalSaleInput(),
      fixture.userId,
    );

    fixture.externalSaleIds.push(first!.id);

    const second = await createExternalSale(
      createExternalSaleInput(),
      fixture.userId,
    );

    fixture.externalSaleIds.push(second!.id);

    expect(first!.summaryNumber).toMatch(/^ESS-\d{5}$/);
    expect(second!.summaryNumber).toMatch(/^ESS-\d{5}$/);

    expect(first!.summaryNumber).not.toBe(
      second!.summaryNumber,
    );
  });

  it("does not save an External Sale when net sale becomes negative", async () => {
    const sequenceBefore = await db.orm.public.NumberSequence
      .where({ id: fixture.sequenceId })
      .first();

    const input = createExternalSaleInput();

    input.items[0].grossSale = 1000;
    input.items[0].discount = 800;
    input.items[0].marketReturn = 300;

    await expect(
      createExternalSale(input, fixture.userId),
    ).rejects.toThrow(
      "Discount and Market Return cannot exceed Gross Sale for Test Dealer One.",
    );

    const sequenceAfter = await db.orm.public.NumberSequence
      .where({ id: fixture.sequenceId })
      .first();

    expect(String(sequenceAfter!.currentNumber)).toBe(
      String(sequenceBefore!.currentNumber),
    );

    const summaries = await db.orm.public.ExternalSale.all();

    expect(
      summaries.some(
        (item) => item.createdById === fixture.userId,
      ),
    ).toBe(false);
  });
});

// =====================================================
// EXTERNAL SALES RETRIEVAL
// =====================================================

describe("External Sales Integration - Retrieval", () => {
  it("retrieves an External Sale with its dealer items", async () => {
    const created = await createExternalSale(
      createExternalSaleInput(),
      fixture.userId,
    );

    fixture.externalSaleIds.push(created!.id);

    const result = await getExternalSaleById(created!.id);

    expect(result).not.toBeNull();
    expect(result!.id).toBe(created!.id);
    expect(result!.summaryNumber).toBe(created!.summaryNumber);
    expect(result!.items).toHaveLength(1);
    expect(result!.items[0].dealerName).toBe("Test Dealer One");
  });

  it("returns null for an unknown External Sale", async () => {
    const result = await getExternalSaleById(randomUUID());

    expect(result).toBeNull();
  });
});

// =====================================================
// EXTERNAL SALES LIST
// =====================================================

describe("External Sales Integration - List", () => {
  it("returns created External Sales with correct totals", async () => {
    const input = createExternalSaleInput();

    const created = await createExternalSale(
      input,
      fixture.userId,
    );

    fixture.externalSaleIds.push(created!.id);

    const result = await getExternalSales({
      search: created!.summaryNumber,
      page: 1,
      limit: 10,
    });

    expect(result.summaries).toHaveLength(1);

    const summary = result.summaries[0];

    expect(summary.id).toBe(created!.id);
    expect(summary.summaryNumber).toBe(created!.summaryNumber);
    expect(summary.dealerCount).toBe(1);

    expect(Number(summary.grossSale)).toBe(10000);
    expect(Number(summary.discount)).toBe(500);
    expect(Number(summary.marketReturn)).toBe(300);
    expect(Number(summary.netSale)).toBe(9200);
    expect(Number(summary.creditGiven)).toBe(1000);
    expect(Number(summary.cashCollection)).toBe(5000);
    expect(Number(summary.chequeAmount)).toBe(3200);
  });

  it("searches External Sales by summary number", async () => {
    const created = await createExternalSale(
      createExternalSaleInput(),
      fixture.userId,
    );

    fixture.externalSaleIds.push(created!.id);

    const result = await getExternalSales({
      search: created!.summaryNumber,
      page: 1,
      limit: 10,
    });

    expect(
      result.summaries.some(
        (item) => item.id === created!.id,
      ),
    ).toBe(true);
  });

  it("searches External Sales by area and route", async () => {
    const input = createExternalSaleInput();

    const created = await createExternalSale(
      input,
      fixture.userId,
    );

    fixture.externalSaleIds.push(created!.id);

    const areaResult = await getExternalSales({
      search: input.areaName!,
      page: 1,
      limit: 10,
    });

    expect(
      areaResult.summaries.some(
        (item) => item.id === created!.id,
      ),
    ).toBe(true);

    const routeResult = await getExternalSales({
      search: input.routeName!,
      page: 1,
      limit: 10,
    });

    expect(
      routeResult.summaries.some(
        (item) => item.id === created!.id,
      ),
    ).toBe(true);
  });

  it("filters External Sales by date range", async () => {
    const input = createExternalSaleInput();

    const created = await createExternalSale(
      input,
      fixture.userId,
    );

    fixture.externalSaleIds.push(created!.id);

    const matchingResult = await getExternalSales({
      fromDate: new Date("2026-12-28T00:00:00"),
      toDate: new Date("2026-12-28T00:00:00"),
      search: created!.summaryNumber,
      page: 1,
      limit: 10,
    });

    expect(
      matchingResult.summaries.some(
        (item) => item.id === created!.id,
      ),
    ).toBe(true);

    const nonMatchingResult = await getExternalSales({
      fromDate: new Date("2027-01-01T00:00:00"),
      search: created!.summaryNumber,
      page: 1,
      limit: 10,
    });

    expect(
      nonMatchingResult.summaries.some(
        (item) => item.id === created!.id,
      ),
    ).toBe(false);
  });

  it("supports pagination correctly", async () => {
    const routeName = `Pagination Route ${testPrefix()}`;

    const first = await createExternalSale(
      {
        ...createExternalSaleInput(),
        routeName,
      },
      fixture.userId,
    );

    fixture.externalSaleIds.push(first!.id);

    const second = await createExternalSale(
      {
        ...createExternalSaleInput(),
        routeName,
      },
      fixture.userId,
    );

    fixture.externalSaleIds.push(second!.id);

    const pageOne = await getExternalSales({
      search: routeName,
      page: 1,
      limit: 1,
    });

    const pageTwo = await getExternalSales({
      search: routeName,
      page: 2,
      limit: 1,
    });

    expect(pageOne.summaries).toHaveLength(1);
    expect(pageTwo.summaries).toHaveLength(1);

    expect(pageOne.pagination.total).toBe(2);
    expect(pageOne.pagination.totalPages).toBe(2);

    expect(pageOne.summaries[0].id).not.toBe(
      pageTwo.summaries[0].id,
    );
  });
});

// =====================================================
// EXTERNAL SALES UPDATE
// =====================================================

describe("External Sales Integration - Update", () => {
  it("updates External Sale header details", async () => {
    const created = await createExternalSale(
      createExternalSaleInput(),
      fixture.userId,
    );

    fixture.externalSaleIds.push(created!.id);

    const result = await updateExternalSale(
      created!.id,
      {
        areaName: "Updated Integration Area",
        routeName: "Updated Integration Route",
        notes: "Updated integration notes",
      },
    );

    expect(result).not.toBeNull();
    expect(result!.id).toBe(created!.id);
    expect(result!.areaName).toBe("Updated Integration Area");
    expect(result!.routeName).toBe("Updated Integration Route");
    expect(result!.notes).toBe("Updated integration notes");
  });

  it("updates External Sale items and recalculates net sale", async () => {
    const created = await createExternalSale(
      createExternalSaleInput(),
      fixture.userId,
    );

    fixture.externalSaleIds.push(created!.id);

    const result = await updateExternalSale(
      created!.id,
      {
        items: [
          {
            dealerName: "Updated Test Dealer",
            billNumber: "BILL-UPDATED",
            grossSale: 15000,
            discount: 1000,
            marketReturn: 500,
            creditGiven: 2000,
            cashCollection: 7000,
            chequeNumber: "CHQ-UPDATED",
            chequeAmount: 4500,
          },
        ],
      },
    );

    expect(result).not.toBeNull();
    expect(result!.items).toHaveLength(1);

    const item = result!.items[0];

    expect(item.dealerName).toBe("Updated Test Dealer");
    expect(item.billNumber).toBe("BILL-UPDATED");

    // Net Sale = 15000 - 1000 - 500 = 13500
    expect(Number(item.netSale)).toBe(13500);

    expect(Number(item.grossSale)).toBe(15000);
    expect(Number(item.discount)).toBe(1000);
    expect(Number(item.marketReturn)).toBe(500);

    expect(Number(item.rotation)).toBe(0);
  });

  it("rejects updating a missing External Sale", async () => {
    await expect(
      updateExternalSale(randomUUID(), {
        notes: "Should not update",
      }),
    ).rejects.toThrow("External Sale not found.");
  });

  it("does not replace existing items when update items are omitted", async () => {
    const created = await createExternalSale(
      createExternalSaleInput(),
      fixture.userId,
    );

    fixture.externalSaleIds.push(created!.id);

    const originalItemId = created!.items[0].id;

    const result = await updateExternalSale(
      created!.id,
      {
        notes: "Header only update",
      },
    );

    expect(result!.items).toHaveLength(1);
    expect(result!.items[0].id).toBe(originalItemId);
    expect(result!.items[0].dealerName).toBe("Test Dealer One");
  });
});

// =====================================================
// EXTERNAL SALES DELETE
// =====================================================

describe("External Sales Integration - Delete", () => {
  it("deletes an External Sale and its dealer items", async () => {
    const created = await createExternalSale(
      createExternalSaleInput(),
      fixture.userId,
    );

    fixture.externalSaleIds.push(created!.id);

    expect(created!.items).toHaveLength(1);

    const deleted = await deleteExternalSale(created!.id);

    expect(deleted.id).toBe(created!.id);

    const summary = await db.orm.public.ExternalSale
      .where({ id: created!.id })
      .first();

    const items = await db.orm.public.ExternalSaleItem
      .where({ externalSaleId: created!.id })
      .all();

    expect(summary).toBeNull();
    expect(items).toHaveLength(0);
  });

  it("rejects deleting a missing External Sale", async () => {
    await expect(
      deleteExternalSale(randomUUID()),
    ).rejects.toThrow("External Sale not found.");
  });
});
