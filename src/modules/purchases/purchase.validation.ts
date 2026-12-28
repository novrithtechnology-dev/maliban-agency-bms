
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

const purchaseItemSchema = z.object({
  productId: uuidSchema,

  caseQuantity: nonNegativeNumber.default(0),

  additionalQuantity: nonNegativeNumber.default(0),

  // Optional override; otherwise use the product's configured value.
  unitsPerCase: positiveNumber.optional(),

  // Cost per base unit.
  unitCost: positiveNumber,

  sellingPrice: nonNegativeNumber.default(0),

  discount: nonNegativeNumber.default(0),
}).refine(
  (item) =>
    item.caseQuantity > 0 ||
    item.additionalQuantity > 0,
  {
    message: "Purchase quantity must be greater than zero.",
    path: ["caseQuantity"],
  },
);

export const createPurchaseSchema = z.object({
  supplierId: uuidSchema,

  supplierInvoiceNo: z
    .string()
    .trim()
    .max(100, "Supplier invoice number is too long.")
    .nullable()
    .optional(),

  purchaseDate: z.coerce.date(),

  discount: nonNegativeNumber.default(0),

  taxAmount: nonNegativeNumber.default(0),

  notes: z
    .string()
    .trim()
    .max(1000, "Notes are too long.")
    .nullable()
    .optional(),

  items: z
    .array(purchaseItemSchema)
    .min(1, "At least one purchase item is required.")
    .max(500, "Too many purchase items."),
});

export const updatePurchaseSchema = z.object({
  supplierId: uuidSchema.optional(),

  supplierInvoiceNo: z
    .string()
    .trim()
    .max(100)
    .nullable()
    .optional(),

  purchaseDate: z.coerce.date().optional(),

  discount: nonNegativeNumber.optional(),

  taxAmount: nonNegativeNumber.optional(),

  notes: z
    .string()
    .trim()
    .max(1000)
    .nullable()
    .optional(),

  items: z
    .array(purchaseItemSchema)
    .min(1)
    .max(500)
    .optional(),
}).refine((data) => Object.keys(data).length > 0, {
  message: "At least one field is required.",
});

export const purchaseListQuerySchema = z.object({
  search: z.string().trim().optional(),

  supplierId: uuidSchema.optional(),

  categoryId: uuidSchema.optional(),

  status: z
    .enum(["DRAFT", "POSTED", "CANCELLED", "all"])
    .default("all"),

  period: z
    .enum([
      "today",
      "thisWeek",
      "thisMonth",
      "threeMonths",
      "thisYear",
      "allTime",
    ])
    .default("thisMonth"),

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

export const purchaseIdSchema = z.object({
  id: uuidSchema,
});

export type CreatePurchaseSchema = z.infer<
  typeof createPurchaseSchema
>;

export type UpdatePurchaseSchema = z.infer<
  typeof updatePurchaseSchema
>;

export type PurchaseItemSchema = z.infer<
  typeof purchaseItemSchema
>;
