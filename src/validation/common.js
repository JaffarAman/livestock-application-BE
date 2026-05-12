import { z } from "zod";

export const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ObjectId");

export const role = z.enum(["admin", "manager", "staff"]);

export const dateRange = z.object({
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
});
