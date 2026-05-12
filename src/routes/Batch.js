import express from 'express'
import { createBatchController, updateBatchController, getBatchCategories, getAllBatchesController } from '../controllers/batchController.js'
import { verifyToken } from '../middleware/auth.js'
import { isAdmin } from '../middleware/isAdmin.js'
import { validateBody, validateParams } from '../middleware/validate.js'
import { batchIdParamSchema, createBatchSchema, updateBatchSchema } from '../validation/batchValidation.js'


let routeBatch = express.Router()

// -----------------Batch--------------------------
routeBatch.post("/create-Batch", verifyToken, isAdmin, validateBody(createBatchSchema), createBatchController)
routeBatch.put("/update-Batch/:updateId", verifyToken, isAdmin, validateParams(batchIdParamSchema), validateBody(updateBatchSchema), updateBatchController)
routeBatch.get("/batch-categories", verifyToken, isAdmin, getBatchCategories)
routeBatch.get("/get-all-batches", verifyToken, isAdmin, getAllBatchesController)

export default routeBatch
