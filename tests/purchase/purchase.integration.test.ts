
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
  createPurchase,
  getPurchaseById,
  getPurchases,
  updatePurchase,
  getPurchaseOptions,
  getPurchaseSummary,
  postPurchase,
} from "@/modules/purchases/purchase.repository";

import type { CreatePurchaseInput } from "@/modules/purchases/purchase.types";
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
  supplierId: string;
  productId: string;
  secondProductId: string;
  sequenceId: string;
  sequenceCreated: boolean;
  purchaseIds: string[];
};

let fixture: TestFixture;

const testPrefix = () => randomUUID().replaceAll("-", "").slice(0, 12);

function createPurchaseInput(
  supplierId: string,
  productId: string,
): CreatePurchaseInput {
  return {
    supplierId,
    supplierInvoiceNo: `INV-${testPrefix()}`,
    purchaseDate: new Date("2026-12-23T10:00:00"),
    discount: 0,
    taxAmount: 0,
    notes: "Integration test purchase",
    items: [
      {
        productId,
        caseQuantity: 2,
        additionalQuantity: 5,
        unitsPerCase: 10,
        unitCost: 100,
        sellingPrice: 150,
        discount: 0,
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
    description: "Integration test role",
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
    description: "Integration test category",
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

  const supplier = await db.orm.public.Supplier.create({
    supplierName: `Test Supplier ${suffix}`,
    supplierCode: `SUP_${suffix}`,
    contactPerson: "Integration Tester",
    telephone: "0771234567",
    isActive: true,
    createdById: user.id,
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

  // Reuse existing PURCHASE sequence.
  let sequence = await db.orm.public.NumberSequence
    .where({ documentType: "PURCHASE" })
    .first();

  let sequenceCreated = false;

  if (!sequence) {
    sequence = await db.orm.public.NumberSequence.create({
      documentType: "PURCHASE",
      prefix: "PUR",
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
    supplierId: supplier.id,
    productId: product.id,
    secondProductId: secondProduct.id,
    sequenceId: sequence.id,
    sequenceCreated,
    purchaseIds: [],
  };
}

// =====================================================
// DATABASE CLEANUP
// =====================================================

async function cleanupTestFixtures(): Promise<void> {
  if (!fixture) return;

  // Remove stock transactions created by these tests.
  for (const purchaseId of fixture.purchaseIds) {
    await db.orm.public.StockTransaction
      .where({
        referenceType: "PURCHASE",
        referenceId: purchaseId,
      })
      .deleteAll();

    await db.orm.public.PurchaseItem
      .where({ purchaseId })
      .deleteAll();

    await db.orm.public.Purchase
      .where({ id: purchaseId })
      .deleteAll();
  }

  // Remove inventory created for test products.
  await db.orm.public.Inventory
    .where({ productId: fixture.productId })
    .deleteAll();

  await db.orm.public.Inventory
    .where({ productId: fixture.secondProductId })
    .deleteAll();

  // Remove products and master data.
  await db.orm.public.Product
    .where({ id: fixture.productId })
    .deleteAll();

  await db.orm.public.Product
    .where({ id: fixture.secondProductId })
    .deleteAll();

  await db.orm.public.Supplier
    .where({ id: fixture.supplierId })
    .deleteAll();

  await db.orm.public.Category
    .where({ id: fixture.categoryId })
    .deleteAll();

  await db.orm.public.Unit
    .where({ id: fixture.unitId })
    .deleteAll();

  await db.orm.public.Case
    .where({ id: fixture.caseId })
    .deleteAll();

  await db.orm.public.User
    .where({ id: fixture.userId })
    .deleteAll();

  await db.orm.public.Role
    .where({ id: fixture.roleId })
    .deleteAll();

  // Remove sequence only when this test created it.
  if (fixture.sequenceCreated) {
    await db.orm.public.NumberSequence
      .where({ id: fixture.sequenceId })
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
// PURCHASE CREATION
// =====================================================

describe("Purchase Integration - Create", () => {
  it("creates a purchase with purchase items", async () => {
    const input = createPurchaseInput(
      fixture.supplierId,
      fixture.productId,
    );

    const result = await createPurchase(input, fixture.userId);

    fixture.purchaseIds.push(result!.id);

    expect(result).not.toBeNull();
    expect(result!.purchaseNumber).toMatch(/^PUR-\d{5}$/);
    expect(result!.status).toBe("DRAFT");

    expect(result!.supplierId).toBe(fixture.supplierId);
    expect(result!.items).toHaveLength(1);

    expect(Number(result!.subtotal)).toBe(2500);
    expect(Number(result!.totalAmount)).toBe(2500);

    expect(Number(result!.items[0].baseQuantity)).toBe(25);

    // Draft purchase must not update inventory.
    const inventory = await db.orm.public.Inventory
      .where({ productId: fixture.productId })
      .first();

    expect(inventory).toBeNull();
  });

  it("generates a unique purchase number", async () => {
    const first = await createPurchase(
      createPurchaseInput(fixture.supplierId, fixture.productId),
      fixture.userId,
    );

    fixture.purchaseIds.push(first!.id);

    const second = await createPurchase(
      createPurchaseInput(fixture.supplierId, fixture.secondProductId),
      fixture.userId,
    );

    fixture.purchaseIds.push(second!.id);

    expect(first!.purchaseNumber).not.toBe(second!.purchaseNumber);
  });

  it("rejects an inactive supplier", async () => {
    await db.orm.public.Supplier
      .where({ id: fixture.supplierId })
      .updateFirst({ isActive: false });

    await expect(
      createPurchase(
        createPurchaseInput(fixture.supplierId, fixture.productId),
        fixture.userId,
      ),
    ).rejects.toThrow("Supplier not found or inactive.");
  });

  it("rejects an inactive product", async () => {
    await db.orm.public.Product
      .where({ id: fixture.productId })
      .updateFirst({ isActive: false });

    await expect(
      createPurchase(
        createPurchaseInput(fixture.supplierId, fixture.productId),
        fixture.userId,
      ),
    ).rejects.toThrow("Product not found or inactive");
  });

  it("rejects a discount greater than line value", async () => {
    const input = createPurchaseInput(
      fixture.supplierId,
      fixture.productId,
    );

    input.items[0].discount = 3000;

    await expect(
      createPurchase(input, fixture.userId),
    ).rejects.toThrow("Discount cannot exceed purchase value");
  });

//   it("rejects when purchase number sequence is missing", async () => {
//     await db.orm.public.NumberSequence
//       .where({ documentType: "PURCHASE" })
//       .deleteAll();

//     await expect(
//       createPurchase(
//         createPurchaseInput(fixture.supplierId, fixture.productId),
//         fixture.userId,
//       ),
//     ).rejects.toThrow("Purchase number sequence is not configured.");
//   });
});

// =====================================================
// PURCHASE RETRIEVAL
// =====================================================

describe("Purchase Integration - Retrieval", () => {
  it("retrieves a purchase with supplier and product details", async () => {
    const created = await createPurchase(
      createPurchaseInput(fixture.supplierId, fixture.productId),
      fixture.userId,
    );

    fixture.purchaseIds.push(created!.id);

    const result = await getPurchaseById(created!.id);

    expect(result).not.toBeNull();

    expect(result!.id).toBe(created!.id);
    expect(result!.supplier?.id).toBe(fixture.supplierId);
    expect(result!.supplier?.supplierName).toContain("Test Supplier");

    expect(result!.items).toHaveLength(1);
    expect(result!.items[0].product?.id).toBe(fixture.productId);
    expect(result!.items[0].product?.baseUnit).toContain("Test Packet");
  });

  it("returns null for an unknown purchase", async () => {
    const result = await getPurchaseById(randomUUID());

    expect(result).toBeNull();
  });
});

// =====================================================
// PURCHASE LIST
// =====================================================

describe("Purchase Integration - List", () => {
  it("returns purchases with pagination", async () => {
    const created = await createPurchase(
      createPurchaseInput(fixture.supplierId, fixture.productId),
      fixture.userId,
    );

    fixture.purchaseIds.push(created!.id);

    const result = await getPurchases({
      page: 1,
      limit: 10,
      status: "DRAFT",
    });

    expect(result.purchases.length).toBeGreaterThanOrEqual(1);

    expect(
      result.purchases.some((item) => item.id === created!.id),
    ).toBe(true);

    expect(result.pagination.page).toBe(1);
    expect(result.pagination.limit).toBe(10);
  });

  it("filters purchases by supplier", async () => {
    const created = await createPurchase(
      createPurchaseInput(fixture.supplierId, fixture.productId),
      fixture.userId,
    );

    fixture.purchaseIds.push(created!.id);

    const result = await getPurchases({
      page: 1,
      limit: 10,
      supplierId: fixture.supplierId,
      status: "all",
    });

    expect(
      result.purchases.some((item) => item.id === created!.id),
    ).toBe(true);
  });

  it("filters purchases by category", async () => {
    const created = await createPurchase(
      createPurchaseInput(fixture.supplierId, fixture.productId),
      fixture.userId,
    );

    fixture.purchaseIds.push(created!.id);

    const result = await getPurchases({
      page: 1,
      limit: 10,
      categoryId: fixture.categoryId,
      status: "all",
    });

    expect(
      result.purchases.some((item) => item.id === created!.id),
    ).toBe(true);
  });

  it("searches by supplier invoice number", async () => {
    const input = createPurchaseInput(
      fixture.supplierId,
      fixture.productId,
    );

    input.supplierInvoiceNo = `SEARCH-${testPrefix()}`;

    const created = await createPurchase(input, fixture.userId);

    fixture.purchaseIds.push(created!.id);

    const result = await getPurchases({
      page: 1,
      limit: 10,
      search: input.supplierInvoiceNo,
      status: "all",
    });

    expect(
      result.purchases.some((item) => item.id === created!.id),
    ).toBe(true);
  });
});

// =====================================================
// PURCHASE UPDATE
// =====================================================

describe("Purchase Integration - Update", () => {
  it("updates a draft purchase", async () => {
    const created = await createPurchase(
      createPurchaseInput(fixture.supplierId, fixture.productId),
      fixture.userId,
    );

    fixture.purchaseIds.push(created!.id);

    const result = await updatePurchase(created!.id, {
      supplierInvoiceNo: "UPDATED-INV-001",
      notes: "Updated integration test purchase",
      discount: 100,
    });

    expect(result!.supplierInvoiceNo).toBe("UPDATED-INV-001");
    expect(result!.notes).toBe("Updated integration test purchase");
    expect(Number(result!.totalAmount)).toBe(2400);
    expect(result!.status).toBe("DRAFT");
  });

  it("updates purchase items", async () => {
    const created = await createPurchase(
      createPurchaseInput(fixture.supplierId, fixture.productId),
      fixture.userId,
    );

    fixture.purchaseIds.push(created!.id);

    const result = await updatePurchase(created!.id, {
      items: [
        {
          productId: fixture.productId,
          caseQuantity: 3,
          additionalQuantity: 0,
          unitsPerCase: 10,
          unitCost: 120,
          sellingPrice: 180,
          discount: 0,
        },
      ],
    });

    expect(result!.items).toHaveLength(1);
    expect(Number(result!.items[0].baseQuantity)).toBe(30);
    expect(Number(result!.totalAmount)).toBe(3600);
  });

  it("rejects updating a posted purchase", async () => {
    const created = await createPurchase(
      createPurchaseInput(fixture.supplierId, fixture.productId),
      fixture.userId,
    );

    fixture.purchaseIds.push(created!.id);

    await postPurchase(created!.id, fixture.userId);

    await expect(
      updatePurchase(created!.id, {
        notes: "Should not update",
      }),
    ).rejects.toThrow("Only draft purchases can be updated.");
  });

  it("rejects updating a missing purchase", async () => {
    await expect(
      updatePurchase(randomUUID(), {
        notes: "Missing purchase",
      }),
    ).rejects.toThrow("Purchase not found.");
  });
});

// =====================================================
// PURCHASE OPTIONS
// =====================================================

describe("Purchase Integration - Options", () => {
  it("returns active suppliers and products", async () => {
    const result = await getPurchaseOptions();

    expect(
      result.suppliers.some(
        (supplier) => supplier.id === fixture.supplierId,
      ),
    ).toBe(true);

    expect(
      result.products.some(
        (product) => product.id === fixture.productId,
      ),
    ).toBe(true);
  });

  it("does not return inactive suppliers or products", async () => {
    await db.orm.public.Supplier
      .where({ id: fixture.supplierId })
      .updateFirst({ isActive: false });

    await db.orm.public.Product
      .where({ id: fixture.productId })
      .updateFirst({ isActive: false });

    const result = await getPurchaseOptions();

    expect(
      result.suppliers.some(
        (supplier) => supplier.id === fixture.supplierId,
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
// PURCHASE SUMMARY
// =====================================================

describe("Purchase Integration - Summary", () => {
  it("includes draft purchases in purchase count", async () => {
    const created = await createPurchase(
      createPurchaseInput(fixture.supplierId, fixture.productId),
      fixture.userId,
    );

    fixture.purchaseIds.push(created!.id);

    const summary = await getPurchaseSummary();

    expect(summary.totalPurchases).toBeGreaterThanOrEqual(1);
    expect(summary.draftPurchases).toBeGreaterThanOrEqual(1);
    expect(summary.totalSuppliers).toBeGreaterThanOrEqual(1);
  });

  it("includes posted purchase value in summary", async () => {
    const created = await createPurchase(
      createPurchaseInput(fixture.supplierId, fixture.productId),
      fixture.userId,
    );

    fixture.purchaseIds.push(created!.id);

    await postPurchase(created!.id, fixture.userId);

    const summary = await getPurchaseSummary();

    expect(summary.postedPurchases).toBeGreaterThanOrEqual(1);
    expect(Number(summary.totalPurchaseValue)).toBeGreaterThanOrEqual(2500);
  });
});

// =====================================================
// PURCHASE POSTING
// =====================================================

describe("Purchase Integration - Posting", () => {
  it("posts a purchase and creates inventory", async () => {
    const created = await createPurchase(
      createPurchaseInput(fixture.supplierId, fixture.productId),
      fixture.userId,
    );

    fixture.purchaseIds.push(created!.id);

    const result = await postPurchase(created!.id, fixture.userId);

    expect(result.status).toBe("POSTED");

    const inventory = await db.orm.public.Inventory
      .where({ productId: fixture.productId })
      .first();

    expect(inventory).not.toBeNull();
    expect(Number(inventory!.quantity)).toBe(25);
    expect(Number(inventory!.stockValue)).toBe(2500);
    expect(Number(inventory!.averageCost)).toBe(100);

    const transactions = await db.orm.public.StockTransaction
      .where({
        referenceType: "PURCHASE",
        referenceId: created!.id,
      })
      .all();

    expect(transactions).toHaveLength(1);
    expect(transactions[0].transactionType).toBe("PURCHASE");
    expect(Number(transactions[0].quantityIn)).toBe(25);
  });

  it("updates existing inventory using weighted average cost", async () => {
    await db.orm.public.Inventory.create({
    productId: fixture.productId,
    quantity: new BigNumber("10"),
    averageCost: new BigNumber("80"),
    stockValue: new BigNumber("800"),
    });

    const created = await createPurchase(
      createPurchaseInput(fixture.supplierId, fixture.productId),
      fixture.userId,
    );

    fixture.purchaseIds.push(created!.id);

    await postPurchase(created!.id, fixture.userId);

    const inventory = await db.orm.public.Inventory
      .where({ productId: fixture.productId })
      .first();

    expect(Number(inventory!.quantity)).toBe(35);
    expect(Number(inventory!.stockValue)).toBe(3300);
    expect(Number(inventory!.averageCost)).toBeCloseTo(
      3300 / 35,
      4,
    );
  });

  it("does not allow duplicate posting", async () => {
    const created = await createPurchase(
      createPurchaseInput(fixture.supplierId, fixture.productId),
      fixture.userId,
    );

    fixture.purchaseIds.push(created!.id);

    await postPurchase(created!.id, fixture.userId);

    await expect(
      postPurchase(created!.id, fixture.userId),
    ).rejects.toThrow("Only draft purchases can be posted.");

    const transactions = await db.orm.public.StockTransaction
      .where({
        referenceType: "PURCHASE",
        referenceId: created!.id,
      })
      .all();

    expect(transactions).toHaveLength(1);
  });

  it("rejects posting a missing purchase", async () => {
    await expect(
      postPurchase(randomUUID(), fixture.userId),
    ).rejects.toThrow("Purchase not found.");
  });

  it("rolls back all inventory changes when posting fails", async () => {
    const input = createPurchaseInput(
      fixture.supplierId,
      fixture.productId,
    );

    input.items.push({
      productId: fixture.secondProductId,
      caseQuantity: 1,
      additionalQuantity: 0,
      unitsPerCase: 10,
      unitCost: 100,
      sellingPrice: 150,
      discount: 0,
    });

    const created = await createPurchase(input, fixture.userId);

    fixture.purchaseIds.push(created!.id);

    // Make the second item invalid at repository level.
    // This simulates invalid persisted data and tests transaction rollback.
    const items = await db.orm.public.PurchaseItem
      .where({ purchaseId: created!.id })
      .all();

    const secondItem = items.find(
      (item) => item.productId === fixture.secondProductId,
    );

    expect(secondItem).toBeDefined();

    await db.orm.public.PurchaseItem
    .where({ id: secondItem!.id })
    .updateFirst({
        baseQuantity: new BigNumber("0"),
    });

    await expect(
      postPurchase(created!.id, fixture.userId),
    ).rejects.toThrow("Invalid purchase quantity");

    // First product inventory update must have rolled back.
    const firstInventory = await db.orm.public.Inventory
      .where({ productId: fixture.productId })
      .first();

    expect(firstInventory).toBeNull();

    // Purchase must remain a draft.
    const purchase = await db.orm.public.Purchase
      .where({ id: created!.id })
      .first();

    expect(purchase!.status).toBe("DRAFT");

    // No stock transactions should remain.
    const transactions = await db.orm.public.StockTransaction
      .where({
        referenceType: "PURCHASE",
        referenceId: created!.id,
      })
      .all();

    expect(transactions).toHaveLength(0);
  });
    it("generates unique purchase numbers for concurrent requests", async () => {
    const requests = Array.from({ length: 10 }, (_, index) =>
        createPurchase(
        createPurchaseInput(
            fixture.supplierId,
            index % 2 === 0
            ? fixture.productId
            : fixture.secondProductId,
        ),
        fixture.userId,
        ),
    );

    const results = await Promise.allSettled(requests);

    const successful = results.filter(
        (result) => result.status === "fulfilled",
    );

    const failed = results.filter(
        (result) => result.status === "rejected",
    );

    expect(
        failed,
        failed.map((result) =>
        result.status === "rejected"
            ? String(result.reason)
            : "",
        ).join("\n"),
    ).toHaveLength(0);

    expect(successful).toHaveLength(10);

    const purchases = successful.map((result) => {
        if (result.status !== "fulfilled") {
        throw new Error("Unexpected rejected purchase.");
        }

        fixture.purchaseIds.push(result.value!.id);

        return result.value!;
    });

    const purchaseNumbers = purchases.map(
        (purchase) => purchase.purchaseNumber,
    );

    expect(new Set(purchaseNumbers).size).toBe(10);

    for (const purchaseNumber of purchaseNumbers) {
        expect(purchaseNumber).toMatch(/^PUR-\d{5}$/);
    }
    });
});
