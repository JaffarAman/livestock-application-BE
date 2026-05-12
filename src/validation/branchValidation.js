import { z } from "zod";
import { objectId } from "./common.js";

export const createBranchSchema = z.object({
  name: z.string().min(2).max(80),
  location: z.string().min(2).max(120),
  capacity: z.number().int().min(1).default(500),
});

export const updateBranchSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  location: z.string().min(2).max(120).optional(),
  capacity: z.number().int().min(1).optional(),
});

export const branchIdParamSchema = z.object({
  id: objectId,
});
