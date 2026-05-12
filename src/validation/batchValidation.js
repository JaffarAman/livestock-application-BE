import { z } from "zod";
import { objectId } from "./common.js";

export const createBatchSchema = z.object({
  BatchNum: z.string().trim().min(1, "Batch Number is required").max(30),
  TotalAnimals: z.number().int("Total animals must be an integer").min(1, "Must be at least 1"),
  Category: z.enum(["goat", "cow"], {
    errorMap: () => ({ message: "Category must be goat or cow" })
  }),
  ArrivalDate: z.string().min(1, "Arrival Date is required").refine((value) => !Number.isNaN(Date.parse(value)), {
    message: "Arrival Date must be a valid date",
  }).optional(),
});

export const updateBatchSchema = z.object({
  BatchNum: z.string().trim().min(1).max(30).optional(),
  TotalAnimals: z.number().int().min(1).optional(),
  Category: z.enum(["goat", "cow"]).optional(),
});

export const batchIdParamSchema = z.object({
  updateId: objectId,
});
