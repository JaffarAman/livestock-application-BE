import { z } from "zod";
import { objectId } from "./common.js";

export const reportQuerySchema = z.object({
  type: z.enum(["allocations", "batches", "inventory", "processing", "slaughter"]),
  range: z.enum(["daily", "weekly", "monthly", "custom", "today", "thisWeek", "thisMonth"]).optional(),
  branchId: objectId.optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});
