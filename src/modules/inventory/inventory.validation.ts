import { z } from "zod";

export const inventoryListQuerySchema = z.object({
  search: z.string().trim().optional(),

  categoryId: z.string().uuid().optional(),

  page: z.coerce
    .number()
    .int()
    .min(1)
    .default(1),

  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .default(10),
});

export const inventoryTransactionQuerySchema = z.object({
  page: z.coerce
    .number()
    .int()
    .min(1)
    .default(1),

  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .default(10),
});

export type InventoryListQueryInput = z.infer<
  typeof inventoryListQuerySchema
>;

export type InventoryTransactionQueryInput = z.infer<
  typeof inventoryTransactionQuerySchema
>;