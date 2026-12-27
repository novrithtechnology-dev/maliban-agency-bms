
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
  getInventory,
  getInventorySummary,
  getInventoryTransactions,
} from "@/modules/inventory/inventory.repository";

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
  productId: string;
  secondProductId: string;
};

let fixture: TestFixture;

const testPrefix = () =>
  randomUUID().replaceAll("-", "").slice(0, 12);

// =====================================================
// DATABASE FIXTURE CREATION
// =====================================================

async function createTestFixtures(): Promise<TestFixture> {
  const suffix = testPrefix();

  const role = await db.orm.public.Role.create({
    name: `INV_TEST_ROLE_${suffix}`,
    description: "Inventory integration test role",
  });

  const user = await db.orm.public.User.create({
    username: `inv_test_user_${suffix}`,
    email: `inv_test_${suffix}@example.com`,
    passwordHash: "integration-test-hash",
    fullName: "Inventory Integration Tester",
    roleId: role.id,
    isActive: true,
  });

  const category = await db.orm.public.Category.create({
    categoryName: `INV_TEST_CATEGORY_${suffix}`,
    description: "Inventory integration test category",
    isActive: true,
    createdById: user.id,
  });

  const unit = await db.orm.public.Unit.create({
    unitName: `INV Test Packet ${suffix}`,
    unitCode: `IP_${suffix}`,
    isActive: true,
  });

  const caseItem = await db.orm.public.Case.create({
    caseName: `INV Test Box ${suffix}`,
    caseCode: `IB_${suffix}`,
    isActive: true,
  });

  const product = await db.orm.public.Product.create({
    productName: `INV Test Product ${suffix}`,
    sku: `INV_SKU_${suffix}`,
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
    productName: `INV Test Product Two ${suffix}`,
    sku: `INV_SKU2_${suffix}`,
    categoryId: category.id,
    baseUnitId: unit.id,
    caseId: caseItem.id,
    unitsPerCase: new BigNumber("10"),
    minimumStock: new BigNumber("5"),
    sellingPrice: new BigNumber("200"),
    isActive: true,
    createdById: user.id,
  });

  return {
    roleId: role.id,
    userId: user.id,
    categoryId: category.id,
    unitId: unit.id,
    caseId: caseItem.id,
    productId: product.id,
    secondProductId: secondProduct.id,
  };
}

// =====================================================
// DATABASE CLEANUP
// =====================================================

async function cleanupTestFixtures(): Promise<void> {
  if (!fixture) return;

  // Remove stock transactions.
  await db.orm.public.StockTransaction
    .where({ productId: fixture.productId })
    .deleteAll();

  await db.orm.public.StockTransaction
    .where({ productId: fixture.secondProductId })
    .deleteAll();

  // Remove inventory.
  await db.orm.public.Inventory
    .where({ productId: fixture.productId })
    .deleteAll();

  await db.orm.public.Inventory
    .where({ productId: fixture.secondProductId })
    .deleteAll();

  // Remove products.
  await db.orm.public.Product
    .where({ id: fixture.productId })
    .deleteAll();

  await db.orm.public.Product
    .where({ id: fixture.secondProductId })
    .deleteAll();

  // Remove master data.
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
// INVENTORY LIST
// =====================================================

describe("Inventory Integration - List", () => {
  it("returns active products with inventory details", async () => {
    await db.orm.public.Inventory.create({
      productId: fixture.productId,
      quantity: new BigNumber("100"),
      averageCost: new BigNumber("50"),
      stockValue: new BigNumber("5000"),
    });

    const result = await getInventory({
      page: 1,
      limit: 10,
    });

    const item = result.items.find(
      (entry) => entry.productId === fixture.productId,
    );

    expect(item).toBeDefined();
    expect(item!.productName).toContain("INV Test Product");
    expect(item!.sku).toContain("INV_SKU_");
    expect(item!.categoryId).toBe(fixture.categoryId);
    expect(item!.quantity).toBe("100");
    expect(item!.minimumStock).toBe("5");
    expect(item!.averageCost).toBe("50");
    expect(item!.stockValue).toBe("5000");
    expect(item!.status).toBe("IN_STOCK");
  });

  it("returns products without inventory as out of stock", async () => {
    const result = await getInventory({
      search: `INV_SKU2_`,
      page: 1,
      limit: 10,
    });

    const item = result.items.find(
      (entry) => entry.productId === fixture.secondProductId,
    );

    expect(item).toBeDefined();
    expect(item!.quantity).toBe("0");
    expect(item!.stockValue).toBe("0");
    expect(item!.status).toBe("OUT_OF_STOCK");
  });

  it("filters inventory by product name", async () => {
    const result = await getInventory({
      search: "INV Test Product Two",
      page: 1,
      limit: 10,
    });

    expect(
      result.items.some(
        (item) => item.productId === fixture.secondProductId,
      ),
    ).toBe(true);

    expect(
      result.items.some(
        (item) => item.productId === fixture.productId,
      ),
    ).toBe(false);
  });

  it("filters inventory by SKU", async () => {
    const result = await getInventory({
      search: "INV_SKU2_",
      page: 1,
      limit: 10,
    });

    expect(
      result.items.some(
        (item) => item.productId === fixture.secondProductId,
      ),
    ).toBe(true);
  });

  it("filters inventory by category", async () => {
    const result = await getInventory({
      categoryId: fixture.categoryId,
      page: 1,
      limit: 10,
    });

    expect(
      result.items.some(
        (item) => item.productId === fixture.productId,
      ),
    ).toBe(true);

    expect(
      result.items.some(
        (item) => item.productId === fixture.secondProductId,
      ),
    ).toBe(true);
  });

  it("excludes inactive products", async () => {
    await db.orm.public.Product
      .where({ id: fixture.productId })
      .updateFirst({ isActive: false });

    const result = await getInventory({
      search: "INV_SKU_",
      page: 1,
      limit: 10,
    });

    expect(
      result.items.some(
        (item) => item.productId === fixture.productId,
      ),
    ).toBe(false);
  });

  it("paginates inventory results", async () => {
    const result = await getInventory({
      categoryId: fixture.categoryId,
      page: 1,
      limit: 1,
    });

    expect(result.items).toHaveLength(1);
    expect(result.pagination.page).toBe(1);
    expect(result.pagination.limit).toBe(1);
    expect(result.pagination.totalItems).toBe(2);
    expect(result.pagination.totalPages).toBe(2);
  });
});

// =====================================================
// INVENTORY STATUS
// =====================================================

describe("Inventory Integration - Stock Status", () => {
  it("identifies products with sufficient stock", async () => {
    await db.orm.public.Inventory.create({
      productId: fixture.productId,
      quantity: new BigNumber("100"),
      averageCost: new BigNumber("50"),
      stockValue: new BigNumber("5000"),
    });

    const result = await getInventory({
      search: "INV_SKU_",
      page: 1,
      limit: 10,
    });

    const item = result.items.find(
      (entry) => entry.productId === fixture.productId,
    );

    expect(item!.status).toBe("IN_STOCK");
  });

  it("identifies products at or below minimum stock", async () => {
    await db.orm.public.Inventory.create({
      productId: fixture.productId,
      quantity: new BigNumber("3"),
      averageCost: new BigNumber("50"),
      stockValue: new BigNumber("150"),
    });

    const result = await getInventory({
      search: "INV_SKU_",
      page: 1,
      limit: 10,
    });

    const item = result.items.find(
      (entry) => entry.productId === fixture.productId,
    );

    expect(item!.status).toBe("LOW_STOCK");
  });

  it("identifies zero quantity as out of stock", async () => {
    await db.orm.public.Inventory.create({
      productId: fixture.productId,
      quantity: new BigNumber("0"),
      averageCost: new BigNumber("50"),
      stockValue: new BigNumber("0"),
    });

    const result = await getInventory({
      search: "INV_SKU_",
      page: 1,
      limit: 10,
    });

    const item = result.items.find(
      (entry) => entry.productId === fixture.productId,
    );

    expect(item!.status).toBe("OUT_OF_STOCK");
  });
});

// =====================================================
// INVENTORY SUMMARY
// =====================================================

describe("Inventory Integration - Summary", () => {
  it("calculates stock value and stock item count", async () => {
    const before = await getInventorySummary();

    await db.orm.public.Inventory.create({
      productId: fixture.productId,
      quantity: new BigNumber("10"),
      averageCost: new BigNumber("50"),
      stockValue: new BigNumber("500"),
    });

    await db.orm.public.Inventory.create({
      productId: fixture.secondProductId,
      quantity: new BigNumber("20"),
      averageCost: new BigNumber("100"),
      stockValue: new BigNumber("2000"),
    });

    const after = await getInventorySummary();

    expect(after.stockItems).toBe(before.stockItems);
    expect(Number(after.stockValue)).toBe(
      Number(before.stockValue) + 2500,
    );
  });

  it("updates low stock and out of stock counts correctly", async () => {
    const before = await getInventorySummary();

    await db.orm.public.Inventory.create({
      productId: fixture.productId,
      quantity: new BigNumber("3"),
      averageCost: new BigNumber("50"),
      stockValue: new BigNumber("150"),
    });

    const after = await getInventorySummary();

    expect(after.lowStock).toBe(before.lowStock + 1);
    expect(after.outOfStock).toBe(before.outOfStock - 1);
    expect(Number(after.stockValue)).toBe(
      Number(before.stockValue) + 150,
    );
  });

  it("does not include inactive products in summary", async () => {
    const before = await getInventorySummary();

    await db.orm.public.Product
      .where({ id: fixture.productId })
      .updateFirst({ isActive: false });

    const after = await getInventorySummary();

    expect(after.stockItems).toBe(before.stockItems - 1);
  });
});

// =====================================================
// INVENTORY TRANSACTIONS
// =====================================================

describe("Inventory Integration - Transactions", () => {
  it("returns stock transactions for a product", async () => {
    await db.orm.public.Inventory.create({
      productId: fixture.productId,
      quantity: new BigNumber("25"),
      averageCost: new BigNumber("100"),
      stockValue: new BigNumber("2500"),
    });

    await db.orm.public.StockTransaction.create({
      productId: fixture.productId,
      transactionType: "PURCHASE",
      referenceType: "PURCHASE",
      referenceId: randomUUID(),
      quantityIn: new BigNumber("25"),
      quantityOut: new BigNumber("0"),
      unitCost: new BigNumber("100"),
      totalCost: new BigNumber("2500"),
      balanceAfter: new BigNumber("25"),
      notes: "Inventory integration test",
      createdById: fixture.userId,
    });

    const result = await getInventoryTransactions(
      fixture.productId,
      {
        page: 1,
        limit: 10,
      },
    );

    expect(result.items).toHaveLength(1);
    expect(result.items[0].transactionType).toBe("PURCHASE");
    expect(result.items[0].referenceType).toBe("PURCHASE");
    expect(result.items[0].quantityIn).toBe("25");
    expect(result.items[0].quantityOut).toBe("0");
    expect(result.items[0].unitCost).toBe("100");
    expect(result.items[0].totalCost).toBe("2500");
    expect(result.items[0].balanceAfter).toBe("25");
    expect(result.items[0].notes).toBe(
      "Inventory integration test",
    );
  });

  it("returns transactions in descending date order", async () => {
    await db.orm.public.StockTransaction.create({
      productId: fixture.productId,
      transactionType: "PURCHASE",
      referenceType: "PURCHASE",
      referenceId: randomUUID(),
      quantityIn: new BigNumber("10"),
      quantityOut: new BigNumber("0"),
      unitCost: new BigNumber("50"),
      totalCost: new BigNumber("500"),
      balanceAfter: new BigNumber("10"),
      notes: "Older transaction",
      createdById: fixture.userId,
      createdAt: new Date("2026-12-20T10:00:00.000Z"),
    });

    await db.orm.public.StockTransaction.create({
      productId: fixture.productId,
      transactionType: "PURCHASE",
      referenceType: "PURCHASE",
      referenceId: randomUUID(),
      quantityIn: new BigNumber("20"),
      quantityOut: new BigNumber("0"),
      unitCost: new BigNumber("60"),
      totalCost: new BigNumber("1200"),
      balanceAfter: new BigNumber("30"),
      notes: "Newer transaction",
      createdById: fixture.userId,
      createdAt: new Date("2026-12-24T10:00:00.000Z"),
    });

    const result = await getInventoryTransactions(
      fixture.productId,
      {
        page: 1,
        limit: 10,
      },
    );

    expect(result.items).toHaveLength(2);
    expect(result.items[0].notes).toBe("Newer transaction");
    expect(result.items[1].notes).toBe("Older transaction");
  });

  it("paginates stock transactions", async () => {
    for (let index = 0; index < 3; index++) {
      await db.orm.public.StockTransaction.create({
        productId: fixture.productId,
        transactionType: "PURCHASE",
        referenceType: "PURCHASE",
        referenceId: randomUUID(),
        quantityIn: new BigNumber("10"),
        quantityOut: new BigNumber("0"),
        unitCost: new BigNumber("50"),
        totalCost: new BigNumber("500"),
        balanceAfter: new BigNumber(String((index + 1) * 10)),
        notes: `Pagination transaction ${index}`,
        createdById: fixture.userId,
        createdAt: new Date(
          `2026-12-${20 + index}T10:00:00.000Z`,
        ),
      });
    }

    const result = await getInventoryTransactions(
      fixture.productId,
      {
        page: 1,
        limit: 2,
      },
    );

    expect(result.items).toHaveLength(2);
    expect(result.pagination.page).toBe(1);
    expect(result.pagination.limit).toBe(2);
    expect(result.pagination.totalItems).toBe(3);
    expect(result.pagination.totalPages).toBe(2);
  });

  it("returns empty transactions when product has no stock movements", async () => {
    const result = await getInventoryTransactions(
      fixture.productId,
      {
        page: 1,
        limit: 10,
      },
    );

    expect(result.items).toHaveLength(0);
    expect(result.pagination.totalItems).toBe(0);
  });

  it("throws when product does not exist", async () => {
    await expect(
      getInventoryTransactions(randomUUID(), {
        page: 1,
        limit: 10,
      }),
    ).rejects.toThrow("Product not found.");
  });
});
