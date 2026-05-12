import express from "express";
import { verifyToken } from "../middleware/auth.js";
import { allowRoles } from "../middleware/allowRoles.js";
import { validateBody, validateParams, validateQuery } from "../middleware/validate.js";
import { createProcessing, deleteProcessingRecord, filterProcessingByDate, getAllprocessRecords, getSingleProcess, updateProcessingRecord } from "../controllers/processingController.js";
import { createProcessingSchema, processingIdParamSchema, processingSlaughterParamSchema, updateProcessingSchema } from "../validation/processingValidation.js";
import { inventoryDateRangeSchema } from "../validation/inventoryValidation.js";

const router = express.Router();

router.post("/createProcessing/:slaughterId", verifyToken, allowRoles("manager", "staff"), validateParams(processingSlaughterParamSchema), validateBody(createProcessingSchema), createProcessing)
router.get("/getSingleProcess/:id", verifyToken, validateParams(processingIdParamSchema), getSingleProcess)
router.get("/getAllProcesses", verifyToken, getAllprocessRecords)
router.put("/updateProcess/:id", verifyToken, allowRoles("manager", "staff"), validateParams(processingIdParamSchema), validateBody(updateProcessingSchema), updateProcessingRecord)
router.get("/filterByDate", verifyToken, validateQuery(inventoryDateRangeSchema), filterProcessingByDate)
router.delete("/deleteProcess/:id", verifyToken, allowRoles("manager", "staff"), validateParams(processingIdParamSchema), deleteProcessingRecord)

export default router;
