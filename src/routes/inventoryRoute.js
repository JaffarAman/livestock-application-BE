import express from "express";
import { getAllInventories, getInventory, getInventoryByDateRange } from "../controllers/inventoryController.js";
import { verifyToken } from "../middleware/auth.js";
import { isAdmin } from "../middleware/isAdmin.js";
import { allowRoles } from "../middleware/allowRoles.js";
import { validateQuery } from "../middleware/validate.js";
import { inventoryDateRangeSchema } from "../validation/inventoryValidation.js";

const router = express.Router();

router.get("/inventory", verifyToken, allowRoles("manager", "staff"), getInventory);

router.get("/inventories", verifyToken, isAdmin, getAllInventories);
router.get("/inventory/date-range", verifyToken, allowRoles("manager", "staff"), validateQuery(inventoryDateRangeSchema), getInventoryByDateRange);



export default router;
