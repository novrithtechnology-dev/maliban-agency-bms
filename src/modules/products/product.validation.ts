import { z } from "zod";

const uuidSchema = z.string().uuid("Invalid ID.");

const productNameSchema = z
  .string()
  .trim()
  .min(1, "Product name is required.")
  .max(150, "Product name is too long.");

const skuSchema = z
  .string()
  .trim()
  .min(1, "SKU is required.")
  .max(50, "SKU is too long.")
  .transform((value) => value.toUpperCase());

const nonNegativeNumber = z.coerce
  .number()
  .finite("Invalid number.")
  .min(0, "Value cannot be negative.");

export const createProductSchema = z.object({
  productName: productNameSchema,

  sku: skuSchema,

  categoryId: uuidSchema.nullable().optional(),

  baseUnitId: uuidSchema,

  caseId: uuidSchema.nullable().optional(),

  unitsPerCase: nonNegativeNumber.default(0),

  minimumStock: nonNegativeNumber.default(0),

  sellingPrice: nonNegativeNumber.default(0),
});

export const updateProductSchema = z
  .object({
    productName: productNameSchema.optional(),

    sku: skuSchema.optional(),

    categoryId: uuidSchema.nullable().optional(),

    baseUnitId: uuidSchema.optional(),

    caseId: uuidSchema.nullable().optional(),

    unitsPerCase: nonNegativeNumber.optional(),

    minimumStock: nonNegativeNumber.optional(),

    sellingPrice: nonNegativeNumber.optional(),

    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required.",
  });

export const productListQuerySchema = z.object({
  search: z.string().trim().optional(),

  categoryId: uuidSchema.optional(),

  status: z
    .enum(["active", "inactive", "all"])
    .default("active"),

  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const productIdSchema = z.object({
  id: uuidSchema,
});

export type CreateProductSchema = z.infer<
  typeof createProductSchema
>;

export type UpdateProductSchema = z.infer<
  typeof updateProductSchema
>;