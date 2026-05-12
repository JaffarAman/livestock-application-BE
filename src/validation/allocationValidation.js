import { z } from "zod";
import { objectId } from "./common.js";

export const createAllocationSchema = z.object({
  batchId: objectId,
  branchId: objectId,
  quantity: z.number().int().min(1),
});

export const receiveAllocationSchema = z.object({
  receivedAnimals: z.number().int().min(1).optional(),
  status: z.enum(["Pending", "Received"]).optional(),
});

export const allocationIdParamSchema = z.object({
  id: objectId,
});

export const allocationReceiveParamSchema = z.object({
  allocationId: objectId,
});
