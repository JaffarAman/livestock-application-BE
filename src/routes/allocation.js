import express from "express";
import {
  allocationController,
  deleteAllocation,
  getAllAllocations,
} from "../controllers/allocationController.js";
import { verifyToken } from "../middleware/auth.js";
import { isAdmin } from "../middleware/isAdmin.js";
import { validateBody, validateParams } from "../middleware/validate.js";
import {
  allocationIdParamSchema,
  createAllocationSchema,
} from "../validation/allocationValidation.js";

const routeAllcoaion = express.Router();

// Sirf Admin — create/delete
routeAllcoaion.post("/create-allocation", verifyToken, isAdmin, validateBody(createAllocationSchema), allocationController);
routeAllcoaion.delete("/delete-allocation/:id", verifyToken, isAdmin, validateParams(allocationIdParamSchema), deleteAllocation);

// Admin + Manager + Staff — get (everyone authenticated can see)
routeAllcoaion.get("/get-all-allocations", verifyToken, getAllAllocations);


export default routeAllcoaion;
