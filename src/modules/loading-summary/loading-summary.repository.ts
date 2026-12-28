
import { db } from "@/prisma/db";
import { BigNumber } from "@prisma/orm-postgres/runtime";

import type {
  CreateLoadingSummaryInput,
  UpdateLoadingSummaryInput,
  LoadingSummaryListQuery,
  LoadingSummaryListItem,
  LoadingSummaryOptions,
  LoadingSummarySummary,
  LoadingSummaryPeriod,
} from "./loading-summary.types";

const STATUS = {
  DRAFT: "DRAFT",
  POSTED: "POSTED",
  CANCELLED: "CANCELLED",
} as const;

function decimal(value: unknown): BigNumber {
  return new BigNumber(String(value ?? 0));
}

function numberString(value: unknown): string {
  return String(value ?? 0);
}

function calculateInvoiceQuantity(
  caseQuantity: number,
  unitQuantity: number,
  unitsPerCase: number,
): BigNumber {
  return decimal(caseQuantity)
    .multipliedBy(decimal(unitsPerCase))
    .plus(decimal(unitQuantity));
}

function getDateEnd(date: Date): Date {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
}

type TransactionClient =
  Parameters<Parameters<typeof db.transaction>[0]>[0];

async function generateSummaryNumber(
  tx: TransactionClient,
): Promise<string> {
  const maxAttempts = 10;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const sequence = await tx.orm.public.NumberSequence
      .where({ documentType: "LOADING_SUMMARY" })
      .first();

    if (!sequence) {
      throw new Error(
        "Loading Summary number sequence is not configured.",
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
      return `${sequence.prefix}-${String(nextNumber).padStart(
        sequence.numberLength,
        "0",
      )}`;
    }
  }

  throw new Error(
    "Unable to generate Loading Summary number. Please retry.",
  );
}

async function prepareItems(
  tx: TransactionClient,
  items: CreateLoadingSummaryInput["items"],
) {
  const prepared = [];

  for (const item of items) {
    const product = await tx.orm.public.Product
      .where({ id: item.productId })
      .first();

    if (!product || !product.isActive) {
      throw new Error(
        `Product not found or inactive: ${item.productId}`,
      );
    }

    const unitsPerCase = decimal(product.unitsPerCase);

    if (unitsPerCase.isLessThanOrEqualTo(0)) {
      throw new Error(
        `Invalid units per case for ${product.productName}.`,
      );
    }

    const invoiceQuantity = calculateInvoiceQuantity(
      item.caseQuantity,
      item.unitQuantity,
      Number(unitsPerCase),
    );

    const freeQuantity = decimal(item.freeQuantity);
    const totalQuantity = invoiceQuantity.plus(freeQuantity);

    const returnQuantity = decimal(item.returnQuantity);
    const returnFreeQuantity = decimal(item.returnFreeQuantity);

    if (returnQuantity.isGreaterThan(invoiceQuantity)) {
      throw new Error(
        `Return quantity cannot exceed invoice quantity for ${product.productName}.`,
      );
    }

    if (returnFreeQuantity.isGreaterThan(freeQuantity)) {
      throw new Error(
        `Return free quantity cannot exceed free quantity for ${product.productName}.`,
      );
    }

    const netStockDeduction = totalQuantity
      .minus(returnQuantity)
      .minus(returnFreeQuantity);

    const netSalesQuantity = invoiceQuantity.minus(returnQuantity);

    const lineAmount = netSalesQuantity.multipliedBy(
      decimal(item.unitRate),
    );

    prepared.push({
      productId: item.productId,
      unitRate: decimal(item.unitRate),

      caseQuantity: decimal(item.caseQuantity),
      unitQuantity: decimal(item.unitQuantity),
      unitsPerCase,

      freeQuantity,

      invoiceQuantity,
      totalQuantity,

      returnQuantity,
      returnFreeQuantity,

      netStockDeduction,
      netSalesQuantity,
      lineAmount,
    });
  }

  return prepared;
}

export async function createLoadingSummary(
  input: CreateLoadingSummaryInput,
  createdById: string,
) {
  return db.transaction(async (tx) => {
    const salesRep = await tx.orm.public.SalesRep
      .where({ id: input.salesRepId })
      .first();

    if (!salesRep || !salesRep.isActive) {
      throw new Error("Sales representative not found or inactive.");
    }

    const preparedItems = await prepareItems(tx, input.items);

    // const totalSalesAmount = preparedItems.reduce(
    //   (sum, item) => sum.plus(
    //     item.netSalesQuantity.multipliedBy(item.unitRate),
    //   ),
    //   decimal(0),
    // );

    // const totalReturnAmount = preparedItems.reduce(
    //   (sum, item) => sum.plus(
    //     item.returnQuantity.multipliedBy(item.unitRate),
    //   ),
    //   decimal(0),
    // );

    // const netSalesAmount = totalSalesAmount.minus(totalReturnAmount);

    const totalSalesAmount = preparedItems.reduce(
    (sum, item) =>
        sum.plus(
        item.invoiceQuantity.multipliedBy(item.unitRate),
        ),
    decimal(0),
    );

    const totalReturnAmount = preparedItems.reduce(
    (sum, item) =>
        sum.plus(
        item.returnQuantity.multipliedBy(item.unitRate),
        ),
    decimal(0),
    );

    const netSalesAmount = totalSalesAmount.minus(totalReturnAmount);

    const summaryNumber = await generateSummaryNumber(tx);

    const summary = await tx.orm.public.LoadingSummary.create({
      summaryNumber,
      salesRepId: input.salesRepId,
      invoiceNumbers: input.invoiceNumbers ?? null,
      invoiceDate: input.invoiceDate,

      totalSalesAmount,
      totalReturnAmount,
      netSalesAmount,

      status: STATUS.DRAFT,
      remarks: input.remarks ?? null,
      createdById,
    });

    for (const item of preparedItems) {
      await tx.orm.public.LoadingSummaryItem.create({
        loadingSummaryId: summary.id,
        ...item,
      });
    }

    return getLoadingSummaryById(summary.id, tx);
  });
}

export async function getLoadingSummaryById(
  id: string,
  client: typeof db | TransactionClient = db,
) {
  const summary = await client.orm.public.LoadingSummary
    .where({ id })
    .first();

  if (!summary) return null;

  const [salesRep, items, products, units, cases] =
    await Promise.all([
      client.orm.public.SalesRep
        .where({ id: summary.salesRepId })
        .first(),

      client.orm.public.LoadingSummaryItem
        .where({ loadingSummaryId: id })
        .all(),

      client.orm.public.Product.all(),
      client.orm.public.Unit.all(),
      client.orm.public.Case.all(),
    ]);

  return {
    ...summary,

    salesRep: salesRep
      ? {
          id: salesRep.id,
          repName: salesRep.repName,
        }
      : null,

    items: items.map((item) => {
      const product = products.find(
        (p) => p.id === item.productId,
      );

      const unit = units.find(
        (u) => u.id === product?.baseUnitId,
      );

      const caseItem = cases.find(
        (c) => c.id === product?.caseId,
      );

      return {
        ...item,

        product: product
          ? {
              id: product.id,
              productName: product.productName,
              sku: product.sku,
              baseUnit: unit?.unitName ?? "",
              caseName: caseItem?.caseName ?? null,
            }
          : null,
      };
    }),
  };
}

export async function getLoadingSummaries(
  query: LoadingSummaryListQuery,
) {
  const [summaries, salesReps, items] = await Promise.all([
    db.orm.public.LoadingSummary.all(),
    db.orm.public.SalesRep.all(),
    db.orm.public.LoadingSummaryItem.all(),
  ]);

  const repMap = new Map(
    salesReps.map((rep) => [rep.id, rep]),
  );

  const itemsMap = new Map<
    string,
    typeof items
  >();

  for (const item of items) {
    const current = itemsMap.get(item.loadingSummaryId);

    if (current) {
      current.push(item);
    } else {
      itemsMap.set(item.loadingSummaryId, [item]);
    }
  }

  let filtered = summaries;

  if (query.salesRepId) {
    filtered = filtered.filter(
      (summary) => summary.salesRepId === query.salesRepId,
    );
  }

  if (query.status && query.status !== "all") {
    filtered = filtered.filter(
      (summary) => summary.status === query.status,
    );
  }

  if (query.fromDate) {
    filtered = filtered.filter(
      (summary) => new Date(summary.invoiceDate) >= query.fromDate!,
    );
  }

  if (query.toDate) {
    const endDate = getDateEnd(query.toDate);

    filtered = filtered.filter(
      (summary) => new Date(summary.invoiceDate) <= endDate,
    );
  }

  if (query.search) {
    const search = query.search.toLowerCase();

    filtered = filtered.filter((summary) => {
      const rep = repMap.get(summary.salesRepId);

      return (
        summary.summaryNumber.toLowerCase().includes(search) ||
        (summary.invoiceNumbers ?? "").toLowerCase().includes(search) ||
        (rep?.repName ?? "").toLowerCase().includes(search)
      );
    });
  }

  filtered.sort(
    (a, b) =>
      new Date(b.invoiceDate).getTime() -
      new Date(a.invoiceDate).getTime(),
  );

  const total = filtered.length;
  const offset = (query.page - 1) * query.limit;

  const pageItems = filtered.slice(
    offset,
    offset + query.limit,
  );

  const result: LoadingSummaryListItem[] = pageItems.map(
    (summary) => {
      const summaryItems = itemsMap.get(summary.id) ?? [];

      return {
        id: summary.id,
        summaryNumber: summary.summaryNumber,
        salesRepName:
          repMap.get(summary.salesRepId)?.repName ?? "Unknown",
        invoiceNumbers: summary.invoiceNumbers,
        invoiceDate: new Date(summary.invoiceDate).toISOString(),
        itemCount: summaryItems.length,
        totalSalesAmount: numberString(summary.totalSalesAmount),
        totalReturnAmount: numberString(summary.totalReturnAmount),
        netSalesAmount: numberString(summary.netSalesAmount),
        status: summary.status,
      };
    },
  );

  return {
    summaries: result,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

export async function updateLoadingSummary(
  id: string,
  input: UpdateLoadingSummaryInput,
) {
  return db.transaction(async (tx) => {
    const existing = await tx.orm.public.LoadingSummary
      .where({ id })
      .first();

    if (!existing) {
      throw new Error("Loading Summary not found.");
    }

    if (existing.status !== STATUS.DRAFT) {
      throw new Error("Only draft Loading Summaries can be updated.");
    }

    if (input.salesRepId) {
      const rep = await tx.orm.public.SalesRep
        .where({ id: input.salesRepId })
        .first();

      if (!rep || !rep.isActive) {
        throw new Error("Sales representative not found or inactive.");
      }
    }

    const currentItems = await tx.orm.public.LoadingSummaryItem
      .where({ loadingSummaryId: id })
      .all();

    const preparedItems = input.items
      ? await prepareItems(tx, input.items)
      : currentItems.map((item) => ({
          ...item,
          netSalesQuantity: decimal(item.netSalesQuantity),
          lineAmount: decimal(item.lineAmount),
          returnQuantity: decimal(item.returnQuantity),
          unitRate: decimal(item.unitRate),
        }));

    const totalSalesAmount = preparedItems.reduce(
      (sum, item) => sum.plus(
        decimal(item.netSalesQuantity).plus(
          decimal(item.returnQuantity),
        ).multipliedBy(decimal(item.unitRate)),
      ),
      decimal(0),
    );

    const totalReturnAmount = preparedItems.reduce(
      (sum, item) => sum.plus(
        decimal(item.returnQuantity).multipliedBy(decimal(item.unitRate)),
      ),
      decimal(0),
    );

    const netSalesAmount = totalSalesAmount.minus(totalReturnAmount);

    const updated = await tx.orm.public.LoadingSummary
      .where({
        id,
        status: STATUS.DRAFT,
      })
      .updateFirst({
        salesRepId: input.salesRepId ?? existing.salesRepId,
        invoiceNumbers:
          input.invoiceNumbers !== undefined
            ? input.invoiceNumbers
            : existing.invoiceNumbers,
        invoiceDate: input.invoiceDate ?? existing.invoiceDate,
        remarks:
          input.remarks !== undefined
            ? input.remarks
            : existing.remarks,
        totalSalesAmount,
        totalReturnAmount,
        netSalesAmount,
      });

    if (!updated) {
      throw new Error("Loading Summary could not be updated.");
    }

    if (input.items) {
      for (const item of currentItems) {
        await tx.orm.public.LoadingSummaryItem
          .where({ id: item.id })
          .deleteAll();
      }

      for (const item of preparedItems) {
        await tx.orm.public.LoadingSummaryItem.create({
          loadingSummaryId: id,
          ...item,
        });
      }
    }

    return getLoadingSummaryById(id, tx);
  });
}

export async function getLoadingSummaryOptions(): Promise<LoadingSummaryOptions> {
  const [salesReps, products, units, cases, inventories] = await Promise.all([
    db.orm.public.SalesRep.all(),
    db.orm.public.Product.all(),
    db.orm.public.Unit.all(),
    db.orm.public.Case.all(),
    db.orm.public.Inventory.all(),
  ]);

  return {
    salesReps: salesReps
      .filter((rep) => rep.isActive)
      .map((rep) => ({
        id: rep.id,
        repName: rep.repName,
      })),

    products: products
      .filter((product) => product.isActive)
      .map((product) => ({
        id: product.id,
        productName: product.productName,
        sku: product.sku,
        baseUnit:
          units.find((unit) => unit.id === product.baseUnitId)?.unitName ?? "",
        caseName:
          cases.find((item) => item.id === product.caseId)?.caseName ?? null,
        unitsPerCase: numberString(product.unitsPerCase),
        sellingPrice: numberString(product.sellingPrice),
        availableStock: numberString(
  inventories.find((item) => item.productId === product.id)?.quantity ?? 0,
),
      })),
  };
}

// export async function getLoadingSummarySummary(): Promise<LoadingSummarySummary> {
//   const summaries = await db.orm.public.LoadingSummary.all();

//   const posted = summaries.filter(
//     (summary) => summary.status === STATUS.POSTED,
//   );

//   const totalSalesAmount = posted.reduce(
//     (sum, summary) => sum.plus(decimal(summary.totalSalesAmount)),
//     decimal(0),
//   );

//   const totalReturnAmount = posted.reduce(
//     (sum, summary) => sum.plus(decimal(summary.totalReturnAmount)),
//     decimal(0),
//   );

//   const netSalesAmount = posted.reduce(
//     (sum, summary) => sum.plus(decimal(summary.netSalesAmount)),
//     decimal(0),
//   );

//   return {
//     totalSummaries: summaries.length,
//     draftSummaries: summaries.filter(
//       (summary) => summary.status === STATUS.DRAFT,
//     ).length,
//     postedSummaries: posted.length,
//     totalSalesAmount: numberString(totalSalesAmount),
//     totalReturnAmount: numberString(totalReturnAmount),
//     netSalesAmount: numberString(netSalesAmount),
//   };
// }

function getPeriodDateRange(period: LoadingSummaryPeriod) {
  const now = new Date();

  const start = new Date(now);
  const end = new Date(now);

  start.setHours(0, 0, 0, 0);
  end.setHours(23, 59, 59, 999);

  switch (period) {
    case "today":
      return { start, end };

    case "thisWeek": {
      const day = start.getDay();
      const mondayOffset = day === 0 ? 6 : day - 1;

      start.setDate(start.getDate() - mondayOffset);
      return { start, end };
    }

    case "thisMonth":
      start.setDate(1);
      return { start, end };

    case "last3Months":
      start.setMonth(start.getMonth() - 3);
      return { start, end };

    case "thisYear":
      start.setMonth(0, 1);
      return { start, end };

    case "allTime":
      return null;
  }
}

export async function getLoadingSummarySummary(
  period: LoadingSummaryPeriod,
): Promise<LoadingSummarySummary> {
  const summaries = await db.orm.public.LoadingSummary.all();

  const dateRange = getPeriodDateRange(period);

  const filteredSummaries = dateRange
    ? summaries.filter((summary) => {
        const invoiceDate = new Date(summary.invoiceDate);

        return (
          invoiceDate >= dateRange.start &&
          invoiceDate <= dateRange.end
        );
      })
    : summaries;

  const posted = filteredSummaries.filter(
    (summary) => summary.status === STATUS.POSTED,
  );

  const totalSalesAmount = posted.reduce(
    (sum, summary) =>
      sum.plus(decimal(summary.totalSalesAmount)),
    decimal(0),
  );

  const totalReturnAmount = posted.reduce(
    (sum, summary) =>
      sum.plus(decimal(summary.totalReturnAmount)),
    decimal(0),
  );

  const netSalesAmount = posted.reduce(
    (sum, summary) =>
      sum.plus(decimal(summary.netSalesAmount)),
    decimal(0),
  );

  return {
    totalSummaries: filteredSummaries.length,

    draftSummaries: filteredSummaries.filter(
      (summary) => summary.status === STATUS.DRAFT,
    ).length,

    postedSummaries: posted.length,

    totalSalesAmount: numberString(totalSalesAmount),
    totalReturnAmount: numberString(totalReturnAmount),
    netSalesAmount: numberString(netSalesAmount),
  };
}

export async function postLoadingSummary(
  id: string,
  postedById: string,
) {
  return db.transaction(async (tx) => {
    const summary = await tx.orm.public.LoadingSummary
      .where({ id })
      .first();

    if (!summary) {
      throw new Error("Loading Summary not found.");
    }

    if (summary.status !== STATUS.DRAFT) {
      throw new Error("Only draft Loading Summaries can be posted.");
    }

    const items = await tx.orm.public.LoadingSummaryItem
      .where({ loadingSummaryId: id })
      .all();

    if (items.length === 0) {
      throw new Error("Cannot post a Loading Summary without items.");
    }

    for (const item of items) {
      const deduction = decimal(item.netStockDeduction);

      if (deduction.isLessThanOrEqualTo(0)) {
        continue;
      }

      const inventory = await tx.orm.public.Inventory
        .where({ productId: item.productId })
        .first();

      if (!inventory) {
        throw new Error(
          `Insufficient stock for product ${item.productId}.`,
        );
      }

      const oldQuantity = decimal(inventory.quantity);
      const oldStockValue = decimal(inventory.stockValue);
      const averageCost = decimal(inventory.averageCost);

      if (deduction.isGreaterThan(oldQuantity)) {
        throw new Error(
          `Insufficient stock for product ${item.productId}. Available: ${oldQuantity}, required: ${deduction}.`,
        );
      }

      const newQuantity = oldQuantity.minus(deduction);
      const totalCost = deduction.multipliedBy(averageCost);
      const newStockValue = newQuantity.isZero()
        ? decimal(0)
        : oldStockValue.minus(totalCost);

      const updatedInventory = await tx.orm.public.Inventory
        .where({
          id: inventory.id,
          quantity: inventory.quantity,
          averageCost: inventory.averageCost,
          stockValue: inventory.stockValue,
        })
        .updateFirst({
          quantity: newQuantity,
          stockValue: newStockValue,
        });

      if (!updatedInventory) {
        throw new Error(
          `Inventory changed while posting product ${item.productId}. Please retry.`,
        );
      }

      await tx.orm.public.StockTransaction.create({
        productId: item.productId,
        transactionType: "LOADING_SUMMARY",
        referenceType: "LOADING_SUMMARY",
        referenceId: id,
        quantityIn: decimal(0),
        quantityOut: deduction,
        unitCost: averageCost,
        totalCost,
        balanceAfter: newQuantity,
        notes: `Loading Summary ${summary.summaryNumber}`,
        createdById: postedById,
      });
    }

    const updatedSummary = await tx.orm.public.LoadingSummary
      .where({
        id,
        status: STATUS.DRAFT,
      })
      .updateFirst({
        status: STATUS.POSTED,
        postedAt: new Date(),
        postedById,
      });

    if (!updatedSummary) {
      throw new Error("Loading Summary could not be posted.");
    }

    return {
      ...summary,
      status: STATUS.POSTED,
      postedAt: new Date(),
      postedById,
    };
  });
}
