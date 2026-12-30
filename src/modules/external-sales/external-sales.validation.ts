
import { z } from "zod";

const nonNegativeNumber = z.coerce
  .number()
  .finite("Invalid number.")
  .min(0, "Value cannot be negative.");

const externalSaleItemSchema = z.object({
  dealerName: z.string()
    .trim()
    .min(1, "Dealer name is required.")
    .max(150, "Dealer name is too long."),

  billNumber: z.string()
    .trim()
    .max(50, "Bill number is too long.")
    .nullable()
    .optional(),

  grossSale: nonNegativeNumber.default(0),
  discount: nonNegativeNumber.default(0),
  marketReturn: nonNegativeNumber.default(0),

  creditGiven: nonNegativeNumber.default(0),
  cashCollection: nonNegativeNumber.default(0),

  chequeNumber: z.string()
    .trim()
    .max(100, "Cheque number is too long.")
    .nullable()
    .optional(),

  chequeAmount: nonNegativeNumber.default(0),
});

export const createExternalSaleSchema = z.object({
  summaryDate: z.coerce.date(),

  areaName: z.string()
    .trim()
    .max(150, "Area name is too long.")
    .nullable()
    .optional(),

  routeName: z.string()
    .trim()
    .max(150, "Route name is too long.")
    .nullable()
    .optional(),

  notes: z.string()
    .trim()
    .max(1000, "Notes are too long.")
    .nullable()
    .optional(),

  items: z.array(externalSaleItemSchema)
    .min(1, "At least one dealer bill is required.")
    .max(500, "Too many dealer bills."),
});

export const updateExternalSaleSchema = z.object({
  summaryDate: z.coerce.date().optional(),

  areaName: z.string()
    .trim()
    .max(150)
    .nullable()
    .optional(),

  routeName: z.string()
    .trim()
    .max(150)
    .nullable()
    .optional(),

  notes: z.string()
    .trim()
    .max(1000)
    .nullable()
    .optional(),

  items: z.array(externalSaleItemSchema)
    .min(1)
    .max(500)
    .optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  {
    message: "At least one field is required.",
  },
);

export const externalSaleIdSchema = z.object({
  id: z.string().uuid("Invalid ID."),
});

export const externalSaleListQuerySchema = z.object({
  search: z.string().trim().optional(),

  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),

  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
}).refine(
  (data) =>
    !data.fromDate ||
    !data.toDate ||
    data.fromDate <= data.toDate,
  {
    message: "From date cannot be after to date.",
    path: ["fromDate"],
  },
);

export const externalSalePeriodSchema = z.object({
  period: z.enum([
    "today",
    "thisWeek",
    "thisMonth",
    "threeMonths",
    "thisYear",
    "allTime",
  ]),
});

export type ExternalSaleItemSchema = z.infer<
  typeof externalSaleItemSchema
>;

export type CreateExternalSaleSchema = z.infer<
  typeof createExternalSaleSchema
>;

export type UpdateExternalSaleSchema = z.infer<
  typeof updateExternalSaleSchema
>;

