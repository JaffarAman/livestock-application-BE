import { z } from "zod";
import { objectId } from "./common.js";

export const createSlaughterSchema = z.object({
  batchId: objectId.optional(),
  animalType: z.enum(['cow', 'goat'], {
    errorMap: () => ({ message: "Animal Type must be either 'cow' or 'goat'" })
  }),
  count: z.number().int().min(1),
  meatWeight: z.number().min(0).optional(),
  skinsCount: z.number().int().min(0).optional(),
  payeCount: z.number().int().min(0).optional()
});

export const updateSlaughterSchema = z.object({
  count: z.number().int().min(1).optional(),
  meatWeight: z.number().min(0).optional(),
  skinsCount: z.number().int().min(0).optional(),
  payeCount: z.number().int().min(0).optional()
});

export const slaughterIdParamSchema = z.object({
  id: objectId,
});
