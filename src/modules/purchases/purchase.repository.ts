// src/modules/purchases/purchase.repository.ts

import { db } from "@/prisma/db";
import { BigNumber } from "@prisma/orm-postgres/runtime";

import type {
  CreatePurchaseInput,
  UpdatePurchaseInput,
  PurchaseListQuery,
  PurchaseListItem,
  PurchaseSummary,
  PurchaseOptions,
} from "./purchase.types";

const PURCHASE_STATUS = {
  DRAFT: "DRAFT",
  POSTED: "POSTED",
  CANCELLED: "CANCELLED",
} as const;

const PURCHASE_PREFIX = "PUR";
const PURCHASE_NUMBER_LENGTH = 5;

function decimal(value: unknown): BigNumber {
  return new BigNumber(String(value ?? 0));
}

function numberString(value: unknown): string {
  return String(value ?? 0);
}

function calculateBaseQuantity(
  caseQuantity: number,
  additionalQuantity: number,
  unitsPerCase: number,
): BigNumber {
  return decimal(caseQuantity)
    .multipliedBy(decimal(unitsPerCase))
    .plus(decimal(additionalQuantity));
}

function calculateLineTotal(
  baseQuantity: BigNumber,
  unitCost: number,
  discount: number,
): BigNumber {
  return baseQuantity
    .multipliedBy(decimal(unitCost))
    .minus(decimal(discount));
}

function formatPurchaseNumber(sequence: number | bigint): string {
  return `${PURCHASE_PREFIX}-${String(sequence).padStart(
    PURCHASE_NUMBER_LENGTH,
    "0",
  )}`;
}

function getDateEnd(date: Date): Date {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
}

type PurchasePeriod =
  | "today"
  | "thisWeek"
  | "thisMonth"
  | "threeMonths"
  | "thisYear"
  | "allTime";

function getPurchasePeriodRange(
  period: PurchasePeriod = "thisMonth",
): { fromDate?: Date; toDate?: Date } {
  const now = new Date();
  const toDate = getDateEnd(now);
  const fromDate = new Date(now);

  fromDate.setHours(0, 0, 0, 0);

  switch (period) {
    case "today":
      break;

    case "thisWeek": {
      const day = fromDate.getDay();
      const daysSinceMonday = (day + 6) % 7;
      fromDate.setDate(fromDate.getDate() - daysSinceMonday);
      break;
    }

    case "thisMonth":
      fromDate.setDate(1);
      break;

    case "threeMonths":
      fromDate.setMonth(fromDate.getMonth() - 3);
      break;

    case "thisYear":
      fromDate.setMonth(0, 1);
      break;

    case "allTime":
      return {};
  }

  return { fromDate, toDate };
}

/**
 * Generate the next purchase number.
 *
 * NOTE:
 * NumberSequence must be initialized with documentType = "PURCHASE".
 * Atomic sequence increment still needs to be implemented using the
 * verified Prisma 8 raw SQL execution API before production use.
 */
async function generatePurchaseNumber(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
): Promise<string> {
  const maxAttempts = 10;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const sequence = await tx.orm.public.NumberSequence
      .where({ documentType: "PURCHASE" })
      .first();

    if (!sequence) {
      throw new Error(
        "Purchase number sequence is not configured. Initialize PURCHASE in NumberSequence.",
      );
    }

    const currentNumber = BigInt(String(sequence.currentNumber));
    const nextNumber = currentNumber + BigInt(1);

    const updated = await tx.orm.public.NumberSequence
      .where({
        id: sequence.id,
        currentNumber: sequence.currentNumber,
      })
      .updateFirst({
        currentNumber: nextNumber,
      });

    if (updated) {
      return formatPurchaseNumber(nextNumber);
    }
  }

  throw new Error(
    "Unable to generate purchase number due to concurrent updates. Please retry.",
  );
}

/**
 * Create a purchase as DRAFT.
 * Inventory is not updated at this stage.
 */
export async function createPurchase(
  input: CreatePurchaseInput,
  createdById: string,
) {
  return db.transaction(async (tx) => {
    const supplier = await tx.orm.public.Supplier
      .where({ id: input.supplierId })
      .first();

    if (!supplier || !supplier.isActive) {
      throw new Error("Supplier not found or inactive.");
    }

    // const purchaseNumber = await generatePurchaseNumber(tx);

    const preparedItems = [];

    for (const item of input.items) {
      const product = await tx.orm.public.Product
        .where({ id: item.productId })
        .first();

      if (!product || !product.isActive) {
        throw new Error(`Product not found or inactive: ${item.productId}`);
      }

      const unitsPerCase = item.unitsPerCase ??
        Number(product.unitsPerCase);

      if (unitsPerCase <= 0) {
        throw new Error(
          `Invalid units per case for product ${product.productName}.`,
        );
      }

      const baseQuantity = calculateBaseQuantity(
        item.caseQuantity,
        item.additionalQuantity,
        unitsPerCase,
      );

      const totalAmount = calculateLineTotal(
        baseQuantity,
        item.unitCost,
        item.discount,
      );

      if (totalAmount.isLessThan(0)) {
        throw new Error(
          `Discount cannot exceed purchase value for ${product.productName}.`,
        );
      }

      preparedItems.push({
        productId: item.productId,
        caseQuantity: decimal(item.caseQuantity),
        additionalQuantity: decimal(item.additionalQuantity),
        unitsPerCase: decimal(unitsPerCase),
        baseQuantity,
        unitCost: decimal(item.unitCost),
        sellingPrice: decimal(item.sellingPrice),
        discount: decimal(item.discount),
        totalAmount,
      });
    }

    const subtotal = preparedItems.reduce(
      (total, item) => total.plus(item.totalAmount),
      decimal(0),
    );

    const discount = decimal(input.discount);
    const taxAmount = decimal(input.taxAmount);
    const totalAmount = subtotal.minus(discount).plus(taxAmount);

    if (totalAmount.isLessThan(0)) {
      throw new Error("Purchase total cannot be negative.");
    }

    const purchaseNumber = await generatePurchaseNumber(tx);

    const purchase = await tx.orm.public.Purchase.create({
      purchaseNumber,
      supplierId: input.supplierId,
      supplierInvoiceNo: input.supplierInvoiceNo ?? null,
      purchaseDate: input.purchaseDate,
      subtotal,
      discount,
      taxAmount,
      totalAmount,
      paidAmount: decimal(0),
      balanceAmount: totalAmount,
      status: PURCHASE_STATUS.DRAFT,
      notes: input.notes ?? null,
      createdById,
    });

    for (const item of preparedItems) {
      await tx.orm.public.PurchaseItem.create({
        purchaseId: purchase.id,
        ...item,
      });
    }

    return getPurchaseById(purchase.id, tx);
  });
}

/**
 * Get purchase details.
 */
export async function getPurchaseById(
  id: string,
  client: typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0] = db,
) {
  const purchase = await client.orm.public.Purchase
    .where({ id })
    .first();

  if (!purchase) {
    return null;
  }

  const supplier = await client.orm.public.Supplier
    .where({ id: purchase.supplierId })
    .first();

  const items = await client.orm.public.PurchaseItem
    .where({ purchaseId: id })
    .all();

  const [products, units] = await Promise.all([
  client.orm.public.Product.all(),
  client.orm.public.Unit.all(),
]);

  return {
    ...purchase,
    supplier: supplier
      ? {
          id: supplier.id,
          supplierName: supplier.supplierName,
          supplierCode: supplier.supplierCode,
          telephone: supplier.telephone,
        }
      : null,
    items: items.map((item) => {
      const product = products.find(
        (p) => p.id === item.productId,
      );

      return {
        ...item,
        product: product
          ? {
              id: product.id,
              productName: product.productName,
              sku: product.sku,
              baseUnit:
  units.find((unit) => unit.id === product.baseUnitId)?.unitName ?? "",
            }
          : null,
      };
    }),
  };
}

/**
 * List purchases with filtering and pagination.
 */
// export async function getPurchases(query: PurchaseListQuery) {
//   const [
//     purchases,
//     suppliers,
//     purchaseItems,
//     products,
//   ] = await Promise.all([
//     db.orm.public.Purchase.all(),
//     db.orm.public.Supplier.all(),
//     db.orm.public.PurchaseItem.all(),
//     db.orm.public.Product.all(),
//   ]);

//   let filtered = [...purchases];

//   if (query.supplierId) {
//     filtered = filtered.filter(
//       (p) => p.supplierId === query.supplierId,
//     );
//   }

//   if (query.status && query.status !== "all") {
//     filtered = filtered.filter(
//       (p) => p.status === query.status,
//     );
//   }

//   if (query.fromDate) {
//     filtered = filtered.filter(
//       (p) => new Date(p.purchaseDate) >= query.fromDate!,
//     );
//   }

//   if (query.toDate) {
//     const endDate = getDateEnd(query.toDate);

//     filtered = filtered.filter(
//       (p) => new Date(p.purchaseDate) <= endDate,
//     );
//   }

//   if (query.categoryId) {
//     const categoryProductIds = new Set(
//       products
//         .filter((p) => p.categoryId === query.categoryId)
//         .map((p) => p.id),
//     );

//     const matchingPurchaseIds = new Set(
//       purchaseItems
//         .filter((item) => categoryProductIds.has(item.productId))
//         .map((item) => item.purchaseId),
//     );

//     filtered = filtered.filter(
//       (p) => matchingPurchaseIds.has(p.id),
//     );
//   }

//   if (query.search) {
//     const search = query.search.toLowerCase();

//     filtered = filtered.filter((purchase) => {
//       const supplier = suppliers.find(
//         (s) => s.id === purchase.supplierId,
//       );

//       return (
//         purchase.purchaseNumber.toLowerCase().includes(search) ||
//         (purchase.supplierInvoiceNo ?? "").toLowerCase().includes(search) ||
//         (supplier?.supplierName ?? "").toLowerCase().includes(search)
//       );
//     });
//   }

//   filtered.sort(
//     (a, b) =>
//       new Date(b.purchaseDate).getTime() -
//       new Date(a.purchaseDate).getTime(),
//   );

//   const total = filtered.length;
//   const offset = (query.page - 1) * query.limit;

//   const pagePurchases = filtered.slice(
//     offset,
//     offset + query.limit,
//   );

//   const result: PurchaseListItem[] = pagePurchases.map(
//     (purchase) => {
//       const supplier = suppliers.find(
//         (s) => s.id === purchase.supplierId,
//       );

//       const items = purchaseItems.filter(
//         (item) => item.purchaseId === purchase.id,
//       );

//       const totalCases = items.reduce(
//         (sum, item) => sum.plus(decimal(item.caseQuantity)),
//         decimal(0),
//       );

//       const totalUnits = items.reduce(
//         (sum, item) => sum.plus(decimal(item.baseQuantity)),
//         decimal(0),
//       );

//       return {
//         id: purchase.id,
//         purchaseNumber: purchase.purchaseNumber,
//         supplierName: supplier?.supplierName ?? "Unknown Supplier",
//         supplierInvoiceNo: purchase.supplierInvoiceNo,
//         purchaseDate: new Date(purchase.purchaseDate).toISOString(),
//         itemCount: items.length,
//         totalCases: numberString(totalCases),
//         totalUnits: numberString(totalUnits),
//         subtotal: numberString(purchase.subtotal),
//         discount: numberString(purchase.discount),
//         totalAmount: numberString(purchase.totalAmount),
//         paidAmount: numberString(purchase.paidAmount),
//         balanceAmount: numberString(purchase.balanceAmount),
//         status: purchase.status,
//       };
//     },
//   );

//   return {
//     purchases: result,
//     pagination: {
//       page: query.page,
//       limit: query.limit,
//       total,
//       totalPages: Math.ceil(total / query.limit),
//     },
//   };
// }

export async function getPurchases(query: PurchaseListQuery) {
  const [purchases, suppliers, purchaseItems, products] =
    await Promise.all([
      db.orm.public.Purchase.all(),
      db.orm.public.Supplier.all(),
      db.orm.public.PurchaseItem.all(),
      db.orm.public.Product.all(),
    ]);

  // Build lookup maps once.
  const supplierMap = new Map(
    suppliers.map((supplier) => [supplier.id, supplier]),
  );

  const productMap = new Map(
    products.map((product) => [product.id, product]),
  );

  // Group purchase items by purchase ID.
  const purchaseItemsMap = new Map<
    string,
    typeof purchaseItems
  >();

  for (const item of purchaseItems) {
    const existing = purchaseItemsMap.get(item.purchaseId);

    if (existing) {
      existing.push(item);
    } else {
      purchaseItemsMap.set(item.purchaseId, [item]);
    }
  }

  let filtered = purchases;

  const periodRange = getPurchasePeriodRange(
  query.period ?? "thisMonth",
);

  const effectiveFromDate = query.fromDate
    ? periodRange.fromDate
      ? new Date(
          Math.max(
            query.fromDate.getTime(),
            periodRange.fromDate.getTime(),
          ),
        )
      : query.fromDate
    : periodRange.fromDate;

  const effectiveToDate = query.toDate
    ? periodRange.toDate
      ? new Date(
          Math.min(
            getDateEnd(query.toDate).getTime(),
            periodRange.toDate.getTime(),
          ),
        )
      : getDateEnd(query.toDate)
    : periodRange.toDate;

  if (query.supplierId) {
    filtered = filtered.filter(
      (purchase) => purchase.supplierId === query.supplierId,
    );
  }

  if (query.status && query.status !== "all") {
    filtered = filtered.filter(
      (purchase) => purchase.status === query.status,
    );
  }

  // if (query.fromDate) {
  //   filtered = filtered.filter(
  //     (purchase) =>
  //       new Date(purchase.purchaseDate) >= query.fromDate!,
  //   );
  // }

  // if (query.toDate) {
  //   const endDate = getDateEnd(query.toDate);

  //   filtered = filtered.filter(
  //     (purchase) =>
  //       new Date(purchase.purchaseDate) <= endDate,
  //   );
  // }

  if (effectiveFromDate) {
    filtered = filtered.filter(
      (purchase) =>
        new Date(purchase.purchaseDate) >= effectiveFromDate,
    );
  }

  if (effectiveToDate) {
    filtered = filtered.filter(
      (purchase) =>
        new Date(purchase.purchaseDate) <= effectiveToDate,
    );
  }

  if (query.categoryId) {
    const categoryProductIds = new Set(
      products
        .filter(
          (product) => product.categoryId === query.categoryId,
        )
        .map((product) => product.id),
    );

    filtered = filtered.filter((purchase) => {
      const items = purchaseItemsMap.get(purchase.id) ?? [];

      return items.some((item) =>
        categoryProductIds.has(item.productId),
      );
    });
  }

  if (query.search) {
    const search = query.search.toLowerCase();

    filtered = filtered.filter((purchase) => {
      const supplier = supplierMap.get(purchase.supplierId);

      return (
        purchase.purchaseNumber.toLowerCase().includes(search) ||
        (purchase.supplierInvoiceNo ?? "")
          .toLowerCase()
          .includes(search) ||
        (supplier?.supplierName ?? "")
          .toLowerCase()
          .includes(search)
      );
    });
  }

  filtered.sort(
    (a, b) =>
      new Date(b.purchaseDate).getTime() -
      new Date(a.purchaseDate).getTime(),
  );

  const total = filtered.length;
  const offset = (query.page - 1) * query.limit;

  const pagePurchases = filtered.slice(
    offset,
    offset + query.limit,
  );

  const result: PurchaseListItem[] = pagePurchases.map(
    (purchase) => {
      const supplier = supplierMap.get(purchase.supplierId);
      const items = purchaseItemsMap.get(purchase.id) ?? [];

      const totalCases = items.reduce(
        (sum, item) =>
          sum.plus(decimal(item.caseQuantity)),
        decimal(0),
      );

      const totalUnits = items.reduce(
        (sum, item) =>
          sum.plus(decimal(item.baseQuantity)),
        decimal(0),
      );

      return {
        id: purchase.id,
        purchaseNumber: purchase.purchaseNumber,
        supplierName: supplier?.supplierName ?? "Unknown Supplier",
        supplierInvoiceNo: purchase.supplierInvoiceNo,
        purchaseDate: new Date(
          purchase.purchaseDate,
        ).toISOString(),
        itemCount: items.length,
        totalCases: numberString(totalCases),
        totalUnits: numberString(totalUnits),
        subtotal: numberString(purchase.subtotal),
        discount: numberString(purchase.discount),
        totalAmount: numberString(purchase.totalAmount),
        paidAmount: numberString(purchase.paidAmount),
        balanceAmount: numberString(purchase.balanceAmount),
        status: purchase.status,
      };
    },
  );

  return {
    purchases: result,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

/**
 * Update a draft purchase.
 */
export async function updatePurchase(
  id: string,
  input: UpdatePurchaseInput,
) {
  return db.transaction(async (tx) => {
    const existing = await tx.orm.public.Purchase
      .where({ id })
      .first();

    if (!existing) {
      throw new Error("Purchase not found.");
    }

    if (existing.status !== PURCHASE_STATUS.DRAFT) {
      throw new Error("Only draft purchases can be updated.");
    }

    let preparedItems:
      | {
          productId: string;
          caseQuantity: BigNumber;
          additionalQuantity: BigNumber;
          unitsPerCase: BigNumber;
          baseQuantity: BigNumber;
          unitCost: BigNumber;
          sellingPrice: BigNumber;
          discount: BigNumber;
          totalAmount: BigNumber;
        }[]
      | undefined;

    if (input.items) {
      preparedItems = [];

      for (const item of input.items) {
        const product = await tx.orm.public.Product
          .where({ id: item.productId })
          .first();

        if (!product || !product.isActive) {
          throw new Error(`Product not found or inactive: ${item.productId}`);
        }

        const unitsPerCase = item.unitsPerCase ??
          Number(product.unitsPerCase);

        if (unitsPerCase <= 0) {
          throw new Error(
            `Invalid units per case for ${product.productName}.`,
          );
        }

        const baseQuantity = calculateBaseQuantity(
          item.caseQuantity,
          item.additionalQuantity,
          unitsPerCase,
        );

        const totalAmount = calculateLineTotal(
          baseQuantity,
          item.unitCost,
          item.discount,
        );

        if (totalAmount.isLessThan(0)) {
          throw new Error(
            `Discount cannot exceed purchase value for ${product.productName}.`,
          );
        }

        preparedItems.push({
          productId: item.productId,
          caseQuantity: decimal(item.caseQuantity),
          additionalQuantity: decimal(item.additionalQuantity),
          unitsPerCase: decimal(unitsPerCase),
          baseQuantity,
          unitCost: decimal(item.unitCost),
          sellingPrice: decimal(item.sellingPrice),
          discount: decimal(item.discount),
          totalAmount,
        });
      }
    }

    const currentItems = await tx.orm.public.PurchaseItem
      .where({ purchaseId: id })
      .all();

    const itemsToCalculate = preparedItems ??
      currentItems.map((item) => ({
        totalAmount: decimal(item.totalAmount),
      }));

    const subtotal = itemsToCalculate.reduce(
      (total, item) => total.plus(item.totalAmount),
      decimal(0),
    );

    const discount = decimal(input.discount ?? existing.discount);
    const taxAmount = decimal(input.taxAmount ?? existing.taxAmount);
    const totalAmount = subtotal.minus(discount).plus(taxAmount);

    if (totalAmount.isLessThan(0)) {
      throw new Error("Purchase total cannot be negative.");
    }

    const updated = await tx.orm.public.Purchase
      .where({ id })
      .updateFirst({
        supplierId: input.supplierId ?? existing.supplierId,
        supplierInvoiceNo:
          input.supplierInvoiceNo !== undefined
            ? input.supplierInvoiceNo
            : existing.supplierInvoiceNo,
        purchaseDate: input.purchaseDate ?? existing.purchaseDate,
        subtotal,
        discount,
        taxAmount,
        totalAmount,
        balanceAmount: totalAmount.minus(
          decimal(existing.paidAmount),
        ),
        notes: input.notes !== undefined
          ? input.notes
          : existing.notes,
      });

    if (!updated) {
      throw new Error("Failed to update purchase.");
    }

    if (preparedItems) {
      for (const item of currentItems) {
        await tx.orm.public.PurchaseItem
          .where({ id: item.id })
          .deleteAll();
      }

      for (const item of preparedItems) {
        await tx.orm.public.PurchaseItem.create({
          purchaseId: id,
          ...item,
        });
      }
    }

    return getPurchaseById(id, tx);
  });
}

/**
 * Get supplier and product options for purchase form.
 */
export async function getPurchaseOptions(): Promise<PurchaseOptions> {
  const [suppliers, products, units, cases] = await Promise.all([
    db.orm.public.Supplier.all(),
    db.orm.public.Product.all(),
    db.orm.public.Unit.all(),
    db.orm.public.Case.all(),
  ]);

  const activeSuppliers = suppliers
    .filter((supplier) => supplier.isActive)
    .map((supplier) => ({
      id: supplier.id,
      supplierName: supplier.supplierName,
      supplierCode: supplier.supplierCode,
    }));

  const activeProducts = products
    .filter((product) => product.isActive)
    .map((product) => {
      const unit = units.find(
        (u) => u.id === product.baseUnitId,
      );

      const caseItem = cases.find(
        (c) => c.id === product.caseId,
      );

      return {
        id: product.id,
        productName: product.productName,
        sku: product.sku,
        baseUnit: unit?.unitName ?? "",
        caseName: caseItem?.caseName ?? null,
        unitsPerCase: numberString(product.unitsPerCase),
        sellingPrice: numberString(product.sellingPrice),
      };
    });

  return {
    suppliers: activeSuppliers,
    products: activeProducts,
  };
}

/**
 * Purchase dashboard summary.
 */
// export async function getPurchaseSummary(): Promise<PurchaseSummary> {
//   const [
//     purchases,
//     suppliers,
//     items,
//   ] = await Promise.all([
//     db.orm.public.Purchase.all(),
//     db.orm.public.Supplier.all(),
//     db.orm.public.PurchaseItem.all(),
//   ]);

//   const totalCases = items.reduce(
//     (sum, item) => sum.plus(decimal(item.caseQuantity)),
//     decimal(0),
//   );

//   const totalUnits = items.reduce(
//     (sum, item) => sum.plus(decimal(item.baseQuantity)),
//     decimal(0),
//   );

//   const totalPurchaseValue = purchases
//     .filter((p) => p.status === PURCHASE_STATUS.POSTED)
//     .reduce(
//       (sum, purchase) =>
//         sum.plus(decimal(purchase.totalAmount)),
//       decimal(0),
//     );

//   return {
//     totalPurchases: purchases.length,
//     totalSuppliers: suppliers.filter((s) => s.isActive).length,
//     totalCases: numberString(totalCases),
//     totalUnits: numberString(totalUnits),
//     totalPurchaseValue: numberString(totalPurchaseValue),
//     draftPurchases: purchases.filter(
//       (p) => p.status === PURCHASE_STATUS.DRAFT,
//     ).length,
//     postedPurchases: purchases.filter(
//       (p) => p.status === PURCHASE_STATUS.POSTED,
//     ).length,
//   };
// }

export async function getPurchaseSummary(
  period: PurchaseListQuery["period"] = "thisMonth",
): Promise<PurchaseSummary> {
  const [purchases, items] = await Promise.all([
    db.orm.public.Purchase.all(),
    db.orm.public.PurchaseItem.all(),
  ]);

  const { fromDate, toDate } = getPurchasePeriodRange(
    period ?? "thisMonth",
  );

  const filteredPurchases = purchases.filter((purchase) => {
    const purchaseDate = new Date(purchase.purchaseDate);

    if (fromDate && purchaseDate < fromDate) {
      return false;
    }

    if (toDate && purchaseDate > toDate) {
      return false;
    }

    return true;
  });

  // const filteredPurchaseIds = new Set(
  //   filteredPurchases
  //     .filter((purchase) => purchase.status === PURCHASE_STATUS.POSTED)
  //     .map((purchase) => purchase.id),
  // );

  const filteredPurchaseIds = new Set(
    filteredPurchases.map((purchase) => purchase.id),
  );

  const filteredItems  = items.filter((item) =>
    filteredPurchaseIds.has(item.purchaseId),
  );

  const totalCases = filteredItems .reduce(
    (sum, item) => sum.plus(decimal(item.caseQuantity)),
    decimal(0),
  );

  const totalUnits = filteredItems .reduce(
    (sum, item) => sum.plus(decimal(item.baseQuantity)),
    decimal(0),
  );

  const totalPurchaseValue = filteredPurchases
    .filter((purchase) => purchase.status === PURCHASE_STATUS.POSTED)
    .reduce(
      (sum, purchase) =>
        sum.plus(decimal(purchase.totalAmount)),
      decimal(0),
    );

  return {
    totalPurchases: filteredPurchases.length,
    totalCases: numberString(totalCases),
    totalUnits: numberString(totalUnits),
    totalPurchaseValue: numberString(totalPurchaseValue),
    draftPurchases: filteredPurchases.filter(
      (purchase) => purchase.status === PURCHASE_STATUS.DRAFT,
    ).length,
    postedPurchases: filteredPurchases.filter(
      (purchase) => purchase.status === PURCHASE_STATUS.POSTED,
    ).length,
  };
}

/**
 * Post a draft purchase to inventory.
 *
 * Updates:
 * - Inventory quantity
 * - Weighted Average Cost
 * - Stock transactions
 * - Purchase status
 *
 * All operations execute inside one database transaction.
 */
export async function postPurchase(
  id: string,
  createdById: string,
) {
  return db.transaction(async (tx) => {
    // 1. Find purchase
    const purchase = await tx.orm.public.Purchase
      .where({ id })
      .first();

    if (!purchase) {
      throw new Error("Purchase not found.");
    }

    if (purchase.status !== PURCHASE_STATUS.DRAFT) {
      throw new Error("Only draft purchases can be posted.");
    }

    // 2. Get purchase items
    const items = await tx.orm.public.PurchaseItem
      .where({ purchaseId: id })
      .all();

    if (items.length === 0) {
      throw new Error("Cannot post a purchase without items.");
    }

    // 3. Update inventory and stock transactions
    for (const item of items) {
      const incomingQuantity = decimal(item.baseQuantity);
      const incomingCost = decimal(item.totalAmount);

      if (incomingQuantity.isLessThanOrEqualTo(0)) {
        throw new Error(
          `Invalid purchase quantity for product ${item.productId}.`,
        );
      }

      // Update Product Master selling price when purchase is posted.
      await tx.orm.public.Product
        .where({ id: item.productId })
        .updateFirst({
          sellingPrice: item.sellingPrice,
        });

      // Effective unit cost includes item-level discount.
      const effectiveUnitCost = incomingCost.dividedBy(
        incomingQuantity,
      );

      const inventory = await tx.orm.public.Inventory
        .where({ productId: item.productId })
        .first();

      let newQuantity: BigNumber;
      let newStockValue: BigNumber;
      let newAverageCost: BigNumber;

      if (inventory) {
        const oldQuantity = decimal(inventory.quantity);
        const oldStockValue = decimal(inventory.stockValue);

        newQuantity = oldQuantity.plus(incomingQuantity);
        newStockValue = oldStockValue.plus(incomingCost);

        if (newQuantity.isLessThanOrEqualTo(0)) {
          throw new Error("Invalid inventory quantity.");
        }

        newAverageCost = newStockValue.dividedBy(newQuantity);

        const updatedInventory = await tx.orm.public.Inventory
          .where({
            id: inventory.id,
            quantity: inventory.quantity,
            averageCost: inventory.averageCost,
            stockValue: inventory.stockValue,
          })
          .updateFirst({
            quantity: newQuantity,
            averageCost: newAverageCost,
            stockValue: newStockValue,
          });

        if (!updatedInventory) {
          throw new Error(
            `Inventory changed while posting product ${item.productId}. Please retry.`,
          );
        }
      } else {
        newQuantity = incomingQuantity;
        newStockValue = incomingCost;
        newAverageCost = effectiveUnitCost;

        await tx.orm.public.Inventory.create({
          productId: item.productId,
          quantity: newQuantity,
          averageCost: newAverageCost,
          stockValue: newStockValue,
        });
      }

      // 4. Create stock transaction
      await tx.orm.public.StockTransaction.create({
        productId: item.productId,
        transactionType: "PURCHASE",
        referenceType: "PURCHASE",
        referenceId: id,
        quantityIn: incomingQuantity,
        quantityOut: decimal(0),
        unitCost: effectiveUnitCost,
        totalCost: incomingCost,
        balanceAfter: newQuantity,
        notes: `Purchase ${purchase.purchaseNumber}`,
        createdById,
      });
    }

    // 5. Change purchase status only if still DRAFT
    const updatedPurchase = await tx.orm.public.Purchase
      .where({
        id,
        status: PURCHASE_STATUS.DRAFT,
      })
      .updateFirst({
        status: PURCHASE_STATUS.POSTED,
      });

    if (!updatedPurchase) {
      throw new Error("Purchase could not be posted.");
    }

    return {
      ...purchase,
      status: PURCHASE_STATUS.POSTED,
    };
  });
}