import { z } from "zod";
import { objectId } from "./common.js";

export const createProcessingSchema = z.object({
  meatWeight: z.number().min(0.1),
  skins: z.number().int().min(1),
  paye: z.number().int().min(1),
});

export const updateProcessingSchema = z.object({
  meatWeight: z.number().min(0.1),
  skins: z.number().int().min(1),
  paye: z.number().int().min(1),
});

export const processingIdParamSchema = z.object({
  id: objectId,
});

export const processingSlaughterParamSchema = z.object({
  slaughterId: objectId,
});
