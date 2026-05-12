import express from "express";
import {verifyToken} from "../middleware/auth.js";
import { createSlaughter, deleteSlaughterRecord, getAllSlaughters, getSingleSlaughter, updateSlaughterRecord } from "../controllers/slaughterController.js";
import { allowRoles } from "../middleware/allowRoles.js";
import { validateBody, validateParams } from "../middleware/validate.js";
import { createSlaughterSchema, slaughterIdParamSchema, updateSlaughterSchema } from "../validation/slaughterValidation.js";

const router = express.Router();
router.post("/createSlaughter", verifyToken, allowRoles("manager", "staff"), validateBody(createSlaughterSchema), createSlaughter);
router.get("/getSingleSlaughter/:id", verifyToken, validateParams(slaughterIdParamSchema), getSingleSlaughter);
router.get("/getAllSlaughters", verifyToken, getAllSlaughters);
router.put("/updateSlaughterRecord/:id", verifyToken, allowRoles("manager", "staff"), validateParams(slaughterIdParamSchema), validateBody(updateSlaughterSchema), updateSlaughterRecord);
router.delete("/deleteSlaughterRecord/:id", verifyToken, allowRoles("manager", "staff"), validateParams(slaughterIdParamSchema), deleteSlaughterRecord);
export default router;
