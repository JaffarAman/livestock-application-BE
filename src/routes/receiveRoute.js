import express from "express";
// import {verifyToken} from "../middleware/verifyToken.js";
import { verifyToken } from "../middleware/auth.js";
import {isManager} from "../middleware/isManager.js"
import {receivedAnimals} from "../controllers/receiveController.js"
import { validateBody, validateParams } from "../middleware/validate.js";
import { allocationReceiveParamSchema, receiveAllocationSchema } from "../validation/allocationValidation.js";

const router = express.Router();

router.post("/receive/:allocationId", verifyToken, isManager, validateParams(allocationReceiveParamSchema), validateBody(receiveAllocationSchema), receivedAnimals)



export default router;
