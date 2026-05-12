import express from "express";
import { exportReport, getReportData } from "../controllers/reportController.js";
import { verifyToken } from "../middleware/auth.js";
import { isAdmin } from "../middleware/isAdmin.js";
import { validateQuery } from "../middleware/validate.js";
import { reportQuerySchema } from "../validation/reportValidation.js";

const router = express.Router();

router.get("/reports/export", verifyToken, isAdmin, validateQuery(reportQuerySchema), exportReport);
router.get("/reports/:type", verifyToken, isAdmin, getReportData);

export default router;
