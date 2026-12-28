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
    Purchase: model(),
    PurchaseItem: model(),
    Supplier: model(),
    Product: model(),
    Unit: model(),
    Case: model(),
    NumberSequence: model(),
    Inventory: model(),
    StockTransaction: model(),
    };

  const orm = {
    public: models,
  };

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
  createPurchase,
  getPurchaseById,
  getPurchases,
  updatePurchase,
  getPurchaseOptions,
  getPurchaseSummary,
  postPurchase,
} from "@/modules/purchases/purchase.repository";

const supplierId = "550e8400-e29b-41d4-a716-446655440001";
const productId = "550e8400-e29b-41d4-a716-446655440002";
const purchaseId = "550e8400-e29b-41d4-a716-446655440003";
const userId = "550e8400-e29b-41d4-a716-446655440004";

const supplier = {
  id: supplierId,
  supplierName: "ABC Suppliers",
  supplierCode: "SUP-001",
  telephone: "0771234567",
  isActive: true,
};

const product = {
  id: productId,
  productName: "Nice Biscuit",
  sku: "NI-001",
  categoryId: "550e8400-e29b-41d4-a716-446655440005",
  baseUnitId: "550e8400-e29b-41d4-a716-446655440006",
  caseId: "550e8400-e29b-41d4-a716-446655440007",
  unitsPerCase: 60,
  sellingPrice: 150,
  isActive: true,
};

const purchase = {
  id: purchaseId,
  purchaseNumber: "PUR-00001",
  supplierId,
  supplierInvoiceNo: "INV-001",
  purchaseDate: new Date("2026-12-23T10:00:00"),
  subtotal: "6000",
  discount: "0",
  taxAmount: "0",
  totalAmount: "6000",
  paidAmount: "0",
  balanceAmount: "6000",
  status: "DRAFT",
  notes: null,
};

const purchaseItem = {
  id: "550e8400-e29b-41d4-a716-446655440008",
  purchaseId,
  productId,
  caseQuantity: "1",
  additionalQuantity: "0",
  unitsPerCase: "60",
  baseQuantity: "60",
  unitCost: "100",
  sellingPrice: "150",
  discount: "0",
  totalAmount: "6000",
};

const createInput = {
  supplierId,
  supplierInvoiceNo: "INV-001",
  purchaseDate: new Date("2026-12-23T10:00:00"),
  discount: 0,
  taxAmount: 0,
  notes: "Test purchase",
  items: [
    {
      productId,
      caseQuantity: 1,
      additionalQuantity: 0,
      unitsPerCase: 60,
      unitCost: 100,
      sellingPrice: 150,
      discount: 0,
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
      callback({
        orm: mocks.orm,
      }),
  );
}


function resetModels() {
  vi.resetAllMocks();
  setupModelMocks();
}

describe("Purchase Repository", () => {
  beforeEach(() => {
    resetModels();
  });

  describe("getPurchaseById", () => {
    it("returns null when purchase does not exist", async () => {
      mocks.first.mockResolvedValueOnce(null);

      const result = await getPurchaseById(purchaseId);

      expect(result).toBeNull();
    });

    it("returns purchase details with supplier and items", async () => {
      mocks.first
        .mockResolvedValueOnce(purchase)
        .mockResolvedValueOnce(supplier);

      mocks.all
        .mockResolvedValueOnce([purchaseItem])
        .mockResolvedValueOnce([product])
        .mockResolvedValueOnce([
          {
            id: product.baseUnitId,
            unitName: "Packet",
          },
        ]);

      const result = await getPurchaseById(purchaseId);

      expect(result).not.toBeNull();
      expect(result?.purchaseNumber).toBe("PUR-00001");
      expect(result?.supplier?.supplierName).toBe("ABC Suppliers");
      expect(result?.items).toHaveLength(1);
      expect(result?.items[0].product?.productName).toBe("Nice Biscuit");
      expect(result?.items[0].product?.baseUnit).toBe("Packet");
    });
  });

  describe("getPurchases", () => {
    it("returns an empty purchase list", async () => {
      mocks.all
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      const result = await getPurchases({
        page: 1,
        limit: 10,
        status: "all",
      });

      expect(result.purchases).toEqual([]);
      expect(result.pagination.total).toBe(0);
      expect(result.pagination.totalPages).toBe(0);
    });

    it("filters purchases by supplier", async () => {
      mocks.all
        .mockResolvedValueOnce([purchase])
        .mockResolvedValueOnce([supplier])
        .mockResolvedValueOnce([purchaseItem])
        .mockResolvedValueOnce([product]);

      const result = await getPurchases({
        page: 1,
        limit: 10,
        supplierId,
        status: "all",
      });

      expect(result.purchases).toHaveLength(1);
      expect(result.purchases[0].supplierName).toBe("ABC Suppliers");
    });

    it("filters purchases by status", async () => {
      mocks.all
        .mockResolvedValueOnce([
          purchase,
          { ...purchase, id: "another-id", status: "POSTED" },
        ])
        .mockResolvedValueOnce([supplier])
        .mockResolvedValueOnce([purchaseItem])
        .mockResolvedValueOnce([product]);

      const result = await getPurchases({
        page: 1,
        limit: 10,
        status: "POSTED",
      });

      expect(result.purchases).toHaveLength(1);
      expect(result.purchases[0].status).toBe("POSTED");
    });

    it("searches by purchase number", async () => {
      mocks.all
        .mockResolvedValueOnce([purchase])
        .mockResolvedValueOnce([supplier])
        .mockResolvedValueOnce([purchaseItem])
        .mockResolvedValueOnce([product]);

      const result = await getPurchases({
        page: 1,
        limit: 10,
        search: "PUR-00001",
        status: "all",
      });

      expect(result.purchases).toHaveLength(1);
    });

    it("returns pagination information", async () => {
      const purchases = Array.from({ length: 15 }, (_, index) => ({
        ...purchase,
        id: `purchase-${index}`,
        purchaseNumber: `PUR-${index}`,
      }));

      mocks.all
        .mockResolvedValueOnce(purchases)
        .mockResolvedValueOnce([supplier])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      const result = await getPurchases({
        page: 2,
        limit: 10,
        status: "all",
      });

      expect(result.purchases).toHaveLength(5);
      expect(result.pagination.total).toBe(15);
      expect(result.pagination.totalPages).toBe(2);
      expect(result.pagination.page).toBe(2);
    });
  });

  describe("getPurchaseOptions", () => {
    it("returns only active suppliers and products", async () => {
      mocks.all
        .mockResolvedValueOnce([
          supplier,
          { ...supplier, id: "inactive-supplier", isActive: false },
        ])
        .mockResolvedValueOnce([
          product,
          { ...product, id: "inactive-product", isActive: false },
        ])
        .mockResolvedValueOnce([
          {
            id: product.baseUnitId,
            unitName: "Packet",
          },
        ])
        .mockResolvedValueOnce([
          {
            id: product.caseId,
            caseName: "Box",
          },
        ]);

      const result = await getPurchaseOptions();

      expect(result.suppliers).toHaveLength(1);
      expect(result.products).toHaveLength(1);
      expect(result.products[0].baseUnit).toBe("Packet");
      expect(result.products[0].caseName).toBe("Box");
    });
  });

  describe("getPurchaseSummary", () => {
    it("calculates purchase dashboard summary", async () => {
      // mocks.all
      //   .mockResolvedValueOnce([
      //     purchase,
      //     { ...purchase, id: "posted-purchase", status: "POSTED" },
      //   ])
      //   .mockResolvedValueOnce([
      //     supplier,
      //     { ...supplier, id: "inactive-supplier", isActive: false },
      //   ])
      //   .mockResolvedValueOnce([
      //     purchaseItem,
      //     { ...purchaseItem, id: "item-2", caseQuantity: "2", baseQuantity: "120" },
      //   ]);

      mocks.all
        .mockResolvedValueOnce([
          purchase,
          { ...purchase, id: "posted-purchase", status: "POSTED" },
        ])
        .mockResolvedValueOnce([
          purchaseItem,
          {
            ...purchaseItem,
            id: "item-2",
            caseQuantity: "2",
            baseQuantity: "120",
          },
        ]);

      const result = await getPurchaseSummary();

      expect(result.totalPurchases).toBe(2);
      expect(result.totalCases).toBe("3");
      expect(result.totalUnits).toBe("180");
      expect(result.totalPurchaseValue).toBe("6000");
      expect(result.draftPurchases).toBe(1);
      expect(result.postedPurchases).toBe(1);
    });

    it("returns zero values when there is no data", async () => {
      mocks.all
        .mockResolvedValueOnce([])
        // .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      const result = await getPurchaseSummary();

      expect(result.totalPurchases).toBe(0);
      expect(result.totalCases).toBe("0");
      expect(result.totalUnits).toBe("0");
      expect(result.totalPurchaseValue).toBe("0");
    });
  });

  describe("createPurchase", () => {
    it("rejects inactive supplier", async () => {
      mocks.first.mockResolvedValueOnce({
        ...supplier,
        isActive: false,
      });

      await expect(
        createPurchase(createInput, userId),
      ).rejects.toThrow("Supplier not found or inactive.");
    });

    it("rejects missing purchase number sequence", async () => {
    mocks.first
        .mockResolvedValueOnce(supplier) // Supplier
        .mockResolvedValueOnce(product)  // Product
        .mockResolvedValueOnce(null);    // NumberSequence

    await expect(
        createPurchase(createInput, userId),
    ).rejects.toThrow(
        "Purchase number sequence is not configured.",
    );
    });

    it("rejects inactive product", async () => {
    mocks.first
        .mockResolvedValueOnce(supplier) // Supplier
        .mockResolvedValueOnce({
        ...product,
        isActive: false,
        }); // Product

    await expect(
        createPurchase(createInput, userId),
    ).rejects.toThrow(
        `Product not found or inactive: ${productId}`,
    );
    });

    it("rejects discount exceeding line purchase value", async () => {
    mocks.first
        .mockResolvedValueOnce(supplier) // Supplier
        .mockResolvedValueOnce(product); // Product

    await expect(
        createPurchase(
        {
            ...createInput,
            items: [
            {
                ...createInput.items[0],
                discount: 7000,
            },
            ],
        },
        userId,
        ),
    ).rejects.toThrow(
        "Discount cannot exceed purchase value",
    );
    });
});

  describe("updatePurchase", () => {
    it("rejects updating a missing purchase", async () => {
      mocks.first.mockResolvedValueOnce(null);

      await expect(
        updatePurchase(purchaseId, {
          notes: "Updated",
        }),
      ).rejects.toThrow("Purchase not found.");
    });

    it("rejects updating a posted purchase", async () => {
      mocks.first.mockResolvedValueOnce({
        ...purchase,
        status: "POSTED",
      });

      await expect(
        updatePurchase(purchaseId, {
          notes: "Updated",
        }),
      ).rejects.toThrow("Only draft purchases can be updated.");
    });
  });
  describe("postPurchase", () => {
  it("rejects when purchase does not exist", async () => {
    mocks.first.mockResolvedValueOnce(null);

    await expect(postPurchase(purchaseId, userId))
      .rejects.toThrow("Purchase not found.");
  });

  it("rejects when purchase is already posted", async () => {
    mocks.first.mockResolvedValueOnce({
      ...purchase,
      status: "POSTED",
    });

    await expect(postPurchase(purchaseId, userId))
      .rejects.toThrow("Only draft purchases can be posted.");
  });

  it("rejects when purchase has no items", async () => {
    mocks.first.mockResolvedValueOnce(purchase);
    mocks.all.mockResolvedValueOnce([]);

    await expect(postPurchase(purchaseId, userId))
      .rejects.toThrow("Cannot post a purchase without items.");
  });

  it("creates inventory when product has no inventory record", async () => {
    mocks.first
      .mockResolvedValueOnce(purchase)
      .mockResolvedValueOnce(null);

    mocks.all.mockResolvedValueOnce([purchaseItem]);

    mocks.create
      .mockResolvedValueOnce({
        id: "inventory-001",
        productId,
        quantity: "60",
        averageCost: "100",
        stockValue: "6000",
      })
      .mockResolvedValueOnce({
        id: "transaction-001",
      });

    // mocks.updateFirst.mockResolvedValueOnce({
    //   ...purchase,
    //   status: "POSTED",
    // });

    mocks.updateFirst
    // Product selling price update
    .mockResolvedValueOnce({
      ...product,
      sellingPrice: purchaseItem.sellingPrice,
    })
    // Purchase status update
    .mockResolvedValueOnce({
      ...purchase,
      status: "POSTED",
    });

    const result = await postPurchase(purchaseId, userId);

    expect(result.status).toBe("POSTED");

    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        productId,
        quantity: expect.anything(),
        averageCost: expect.anything(),
        stockValue: expect.anything(),
      }),
    );
  });

  it("updates existing inventory when posting a purchase", async () => {
    mocks.first
      .mockResolvedValueOnce(purchase)
      .mockResolvedValueOnce({
        id: "inventory-001",
        productId,
        quantity: "100",
        averageCost: "80",
        stockValue: "8000",
      });

    mocks.all.mockResolvedValueOnce([purchaseItem]);

    mocks.updateFirst
      // Product selling price update
      .mockResolvedValueOnce({
        ...product,
        sellingPrice: purchaseItem.sellingPrice,
      })
      // Inventory update
      .mockResolvedValueOnce({
        id: "inventory-001",
        productId,
        quantity: "160",
        averageCost: "87.5",
        stockValue: "14000",
      })
      // Purchase status update
      .mockResolvedValueOnce({
        ...purchase,
        status: "POSTED",
      });

    mocks.create.mockResolvedValueOnce({
      id: "transaction-001",
    });

    const result = await postPurchase(purchaseId, userId);

    expect(result.status).toBe("POSTED");
    expect(mocks.updateFirst).toHaveBeenCalled();
  });

  it("creates a stock transaction when posting", async () => {
    mocks.first
      .mockResolvedValueOnce(purchase)
      .mockResolvedValueOnce(null);

    mocks.all.mockResolvedValueOnce([purchaseItem]);

    mocks.create.mockResolvedValue({
      id: "created-record",
    });

    mocks.updateFirst
      .mockResolvedValueOnce({
        ...product,
        sellingPrice: purchaseItem.sellingPrice,
      })
      .mockResolvedValueOnce({
        ...purchase,
        status: "POSTED",
      });

    await postPurchase(purchaseId, userId);

    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        productId,
        transactionType: "PURCHASE",
        referenceType: "PURCHASE",
        referenceId: purchaseId,
        createdById: userId,
      }),
    );
  });

   it("rejects when purchase status changes before posting", async () => {
  mocks.first
    // First call: Purchase exists
    .mockResolvedValueOnce(purchase)
    // Second call: Existing inventory record
    .mockResolvedValueOnce({
      id: "inventory-001",
      productId,
      quantity: "100",
      averageCost: "80",
      stockValue: "8000",
    });

  mocks.all.mockResolvedValueOnce([purchaseItem]);

  mocks.updateFirst
    // Product selling price update
    .mockResolvedValueOnce({
      ...product,
      sellingPrice: purchaseItem.sellingPrice,
    })
    // Inventory update succeeds
    .mockResolvedValueOnce({
      id: "inventory-001",
      quantity: "160",
      averageCost: "87.5",
      stockValue: "14000",
    })
    // Purchase status update fails
    .mockResolvedValueOnce(null);

  await expect(postPurchase(purchaseId, userId))
    .rejects.toThrow("Purchase could not be posted.");
  });

  it("updates product selling price when posting a purchase", async () => {
    mocks.first
      .mockResolvedValueOnce(purchase)
      .mockResolvedValueOnce(null);

    mocks.all.mockResolvedValueOnce([purchaseItem]);

    mocks.create.mockResolvedValue({
      id: "created-record",
    });

    mocks.updateFirst.mockResolvedValue({
      id: productId,
      sellingPrice: "150",
      status: "POSTED",
    });

    await postPurchase(purchaseId, userId);

    const sellingPriceUpdate = mocks.updateFirst.mock.calls.some(
      ([data]) =>
        String(data?.sellingPrice) === "150",
    );

    expect(sellingPriceUpdate).toBe(true);
  });

});
});
