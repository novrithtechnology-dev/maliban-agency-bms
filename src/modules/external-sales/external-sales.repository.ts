
import { db } from "@/prisma/db";
import { BigNumber } from "@prisma/orm-postgres/runtime";

import type {
  CreateExternalSaleInput,
  UpdateExternalSaleInput,
  ExternalSaleListQuery,
  ExternalSaleListItem,
} from "./external-sales.types";

const decimal = (value: unknown): BigNumber =>
  new BigNumber(String(value ?? 0));

const numberString = (value: unknown): string =>
  String(value ?? 0);

type TransactionClient =
  Parameters<Parameters<typeof db.transaction>[0]>[0];

function calculateNetSale(
  grossSale: unknown,
  discount: unknown,
  marketReturn: unknown,
): BigNumber {
  return decimal(grossSale)
    .minus(decimal(discount))
    .minus(decimal(marketReturn));
}

function getDateEnd(date: Date): Date {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
}

async function generateExternalSaleNumber(
  tx: TransactionClient,
): Promise<string> {
  const maxAttempts = 10;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const sequence = await tx.orm.public.NumberSequence
      .where({ documentType: "EXTERNAL_SALE" })
      .first();

    if (!sequence) {
      throw new Error(
        "External Sale number sequence is not configured.",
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
    "Unable to generate External Sale number. Please retry.",
  );
}

function prepareItems(input: CreateExternalSaleInput["items"]) {
  return input.map((item) => {
    const netSale = calculateNetSale(
      item.grossSale,
      item.discount,
      item.marketReturn,
    );

    if (netSale.isLessThan(0)) {
      throw new Error(
        `Discount and Market Return cannot exceed Gross Sale for ${item.dealerName}.`,
      );
    }

    return {
      dealerName: item.dealerName,
      billNumber: item.billNumber ?? null,
      grossSale: decimal(item.grossSale),
      discount: decimal(item.discount),
      marketReturn: decimal(item.marketReturn),
      rotation: decimal(0),
      netSale,
      creditGiven: decimal(item.creditGiven),
      cashCollection: decimal(item.cashCollection),
      chequeNumber: item.chequeNumber ?? null,
      chequeAmount: decimal(item.chequeAmount),
    };
  });
}

export async function createExternalSale(
  input: CreateExternalSaleInput,
  createdById: string,
) {
  return db.transaction(async (tx) => {
    const preparedItems = prepareItems(input.items);

    const summaryNumber = await generateExternalSaleNumber(tx);

    const summary = await tx.orm.public.ExternalSale.create({
      summaryNumber,
      summaryDate: input.summaryDate,
      areaName: input.areaName ?? null,
      routeName: input.routeName ?? null,
      notes: input.notes ?? null,
      createdById,
    });

    for (const item of preparedItems) {
      await tx.orm.public.ExternalSaleItem.create({
        externalSaleId: summary.id,
        ...item,
      });
    }

    return getExternalSaleById(summary.id, tx);
  });
}

export async function getExternalSaleById(
  id: string,
  client: typeof db | TransactionClient = db,
) {
  const summary = await client.orm.public.ExternalSale
    .where({ id })
    .first();

  if (!summary) return null;

  const items = await client.orm.public.ExternalSaleItem
    .where({ externalSaleId: id })
    .all();

  return {
    ...summary,
    items,
  };
}

export async function getExternalSales(
  query: ExternalSaleListQuery,
) {
  const [summaries, allItems] = await Promise.all([
    db.orm.public.ExternalSale.all(),
    db.orm.public.ExternalSaleItem.all(),
  ]);

  let filtered = summaries;

  if (query.fromDate) {
    filtered = filtered.filter(
      (item) => new Date(item.summaryDate) >= query.fromDate!,
    );
  }

  if (query.toDate) {
    const endDate = getDateEnd(query.toDate);

    filtered = filtered.filter(
      (item) => new Date(item.summaryDate) <= endDate,
    );
  }

  if (query.search) {
    const search = query.search.toLowerCase();

    filtered = filtered.filter((summary) =>
      summary.summaryNumber.toLowerCase().includes(search) ||
      (summary.areaName ?? "").toLowerCase().includes(search) ||
      (summary.routeName ?? "").toLowerCase().includes(search),
    );
  }

  filtered.sort(
    (a, b) =>
      new Date(b.summaryDate).getTime() -
      new Date(a.summaryDate).getTime(),
  );

  const total = filtered.length;
  const offset = (query.page - 1) * query.limit;

  const pageItems = filtered.slice(
    offset,
    offset + query.limit,
  );

  const result: ExternalSaleListItem[] = pageItems.map(
    (summary) => {
      const items = allItems.filter(
        (item) => item.externalSaleId === summary.id,
      );

      const totals = items.reduce(
        (acc, item) => ({
          grossSale: acc.grossSale.plus(decimal(item.grossSale)),
          discount: acc.discount.plus(decimal(item.discount)),
          marketReturn: acc.marketReturn.plus(
            decimal(item.marketReturn),
          ),
          netSale: acc.netSale.plus(decimal(item.netSale)),
          creditGiven: acc.creditGiven.plus(
            decimal(item.creditGiven),
          ),
          cashCollection: acc.cashCollection.plus(
            decimal(item.cashCollection),
          ),
          chequeAmount: acc.chequeAmount.plus(
            decimal(item.chequeAmount),
          ),
        }),
        {
          grossSale: decimal(0),
          discount: decimal(0),
          marketReturn: decimal(0),
          netSale: decimal(0),
          creditGiven: decimal(0),
          cashCollection: decimal(0),
          chequeAmount: decimal(0),
        },
      );

      return {
        id: summary.id,
        summaryNumber: summary.summaryNumber,
        summaryDate: new Date(summary.summaryDate).toISOString(),
        areaName: summary.areaName,
        routeName: summary.routeName,
        dealerCount: items.length,
        grossSale: numberString(totals.grossSale),
        discount: numberString(totals.discount),
        marketReturn: numberString(totals.marketReturn),
        netSale: numberString(totals.netSale),
        creditGiven: numberString(totals.creditGiven),
        cashCollection: numberString(totals.cashCollection),
        chequeAmount: numberString(totals.chequeAmount),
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

export async function updateExternalSale(
  id: string,
  input: UpdateExternalSaleInput,
) {
  return db.transaction(async (tx) => {
    const existing = await tx.orm.public.ExternalSale
      .where({ id })
      .first();

    if (!existing) {
      throw new Error("External Sale not found.");
    }

    const updated = await tx.orm.public.ExternalSale
      .where({ id })
      .updateFirst({
        summaryDate: input.summaryDate ?? existing.summaryDate,
        areaName:
          input.areaName !== undefined
            ? input.areaName
            : existing.areaName,
        routeName:
          input.routeName !== undefined
            ? input.routeName
            : existing.routeName,
        notes:
          input.notes !== undefined
            ? input.notes
            : existing.notes,
      });

    if (!updated) {
      throw new Error("External Sale could not be updated.");
    }

    if (input.items) {
      const currentItems = await tx.orm.public.ExternalSaleItem
        .where({ externalSaleId: id })
        .all();

      const preparedItems = prepareItems(input.items);

      for (const item of currentItems) {
        await tx.orm.public.ExternalSaleItem
          .where({ id: item.id })
          .deleteAll();
      }

      for (const item of preparedItems) {
        await tx.orm.public.ExternalSaleItem.create({
          externalSaleId: id,
          ...item,
        });
      }
    }

    return getExternalSaleById(id, tx);
  });
}

export async function deleteExternalSale(id: string) {
  return db.transaction(async (tx) => {
    const existing = await tx.orm.public.ExternalSale
      .where({ id })
      .first();

    if (!existing) {
      throw new Error("External Sale not found.");
    }

    await tx.orm.public.ExternalSale
      .where({ id })
      .deleteAll();

    return { id };
  });
}

export async function getExternalSaleSummary(period: string) {
  const now = new Date();

  const startDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );

  switch (period) {
    case "today":
      break;

    case "thisWeek": {
      const day = startDate.getDay();
      const diff = day === 0 ? 6 : day - 1;

      startDate.setDate(startDate.getDate() - diff);
      break;
    }

    case "thisMonth":
      startDate.setDate(1);
      break;

    case "threeMonths":
      startDate.setMonth(startDate.getMonth() - 3);
      break;

    case "thisYear":
      startDate.setMonth(0, 1);
      break;

    case "allTime":
      break;

    default:
      throw new Error("Invalid External Sale period.");
  }

  const [summaries, items] = await Promise.all([
    db.orm.public.ExternalSale.all(),
    db.orm.public.ExternalSaleItem.all(),
  ]);

  const filteredSummaries =
    period === "allTime"
      ? summaries
      : summaries.filter((summary) => {
          const date = new Date(summary.summaryDate);

          return date >= startDate && date <= getDateEnd(now);
        });

  const summaryIds = new Set(
    filteredSummaries.map((summary) => summary.id),
  );

  const filteredItems = items.filter((item) =>
    summaryIds.has(item.externalSaleId),
  );

  const totals = filteredItems.reduce(
    (acc, item) => ({
      grossSale: acc.grossSale.plus(decimal(item.grossSale)),
      discount: acc.discount.plus(decimal(item.discount)),
      marketReturn: acc.marketReturn.plus(
        decimal(item.marketReturn),
      ),
      netSale: acc.netSale.plus(decimal(item.netSale)),
      creditGiven: acc.creditGiven.plus(decimal(item.creditGiven)),
      cashCollection: acc.cashCollection.plus(
        decimal(item.cashCollection),
      ),
      chequeAmount: acc.chequeAmount.plus(
        decimal(item.chequeAmount),
      ),
    }),
    {
      grossSale: decimal(0),
      discount: decimal(0),
      marketReturn: decimal(0),
      netSale: decimal(0),
      creditGiven: decimal(0),
      cashCollection: decimal(0),
      chequeAmount: decimal(0),
    },
  );

  return {
    totalSummaries: filteredSummaries.length,
    totalDealerEntries: filteredItems.length,

    totalGrossSale: numberString(totals.grossSale),
    totalDiscount: numberString(totals.discount),
    totalMarketReturn: numberString(totals.marketReturn),
    totalNetSale: numberString(totals.netSale),

    totalCreditGiven: numberString(totals.creditGiven),
    totalCashCollection: numberString(totals.cashCollection),
    totalChequeAmount: numberString(totals.chequeAmount),
  };
}