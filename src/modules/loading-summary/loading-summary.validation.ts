
import { z } from "zod";

const uuidSchema = z.string().uuid("Invalid ID.");

const nonNegativeNumber = z.coerce
  .number()
  .finite("Invalid number.")
  .min(0, "Value cannot be negative.");

const positiveNumber = z.coerce
  .number()
  .finite("Invalid number.")
  .gt(0, "Value must be greater than zero.");

const loadingSummaryItemSchema = z.object({
  productId: uuidSchema,

  unitRate: positiveNumber,

  caseQuantity: nonNegativeNumber.default(0),
  unitQuantity: nonNegativeNumber.default(0),

  freeQuantity: nonNegativeNumber.default(0),

  returnQuantity: nonNegativeNumber.default(0),
  returnFreeQuantity: nonNegativeNumber.default(0),
}).refine(
  (item) => item.caseQuantity > 0 || item.unitQuantity > 0,
  {
    message: "Invoice quantity must be greater than zero.",
    path: ["caseQuantity"],
  },
).refine(
  (item) => item.returnQuantity <=
    item.caseQuantity + item.unitQuantity,
  {
    message: "Return quantity cannot exceed invoice quantity.",
    path: ["returnQuantity"],
  },
);

export const createLoadingSummarySchema = z.object({
  salesRepId: uuidSchema,

  invoiceNumbers: z.string()
    .trim()
    .max(1000, "Invoice numbers are too long.")
    .nullable()
    .optional(),

  invoiceDate: z.coerce.date(),

  remarks: z.string()
    .trim()
    .max(1000, "Remarks are too long.")
    .nullable()
    .optional(),

  items: z.array(loadingSummaryItemSchema)
    .min(1, "At least one product is required.")
    .max(500, "Too many products."),
}).refine(
  (data) =>
    new Set(data.items.map((item) => item.productId)).size ===
    data.items.length,
  {
    message: "Duplicate products are not allowed.",
    path: ["items"],
  },
);

export const updateLoadingSummarySchema = z.object({
  salesRepId: uuidSchema.optional(),

  invoiceNumbers: z.string()
    .trim()
    .max(1000)
    .nullable()
    .optional(),

  invoiceDate: z.coerce.date().optional(),

  remarks: z.string()
    .trim()
    .max(1000)
    .nullable()
    .optional(),

  items: z.array(loadingSummaryItemSchema)
    .min(1)
    .max(500)
    .optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  {
    message: "At least one field is required.",
  },
).refine(
  (data) =>
    !data.items ||
    new Set(data.items.map((item) => item.productId)).size ===
    data.items.length,
  {
    message: "Duplicate products are not allowed.",
    path: ["items"],
  },
);

export const loadingSummaryListQuerySchema = z.object({
  search: z.string().trim().optional(),
  salesRepId: uuidSchema.optional(),

  status: z.enum([
    "DRAFT",
    "POSTED",
    "CANCELLED",
    "all",
  ]).default("all"),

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

export const loadingSummaryPeriodSchema = z.object({
  period: z.enum([
    "today",
    "thisWeek",
    "thisMonth",
    "last3Months",
    "thisYear",
    "allTime",
  ]).default("thisMonth"),
});

export const loadingSummaryIdSchema = z.object({
  id: uuidSchema,
});

export type CreateLoadingSummarySchema = z.infer<
  typeof createLoadingSummarySchema
>;

export type UpdateLoadingSummarySchema = z.infer<
  typeof updateLoadingSummarySchema
>;

export type LoadingSummaryItemSchema = z.infer<
  typeof loadingSummaryItemSchema
>;
