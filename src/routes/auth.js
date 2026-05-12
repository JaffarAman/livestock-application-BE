import express from "express";
import {
  changePassword,
  forgetPassword,
  getAdminStats,
  getAllUsersController,
  loginUserController,
  logoutUserController,
  verifyOtp,
  updateUserController,
  deleteUserController,
  createUserController,
  getBranchStaffController,
  getBranchStats,
} from "../controllers/authController.js";
import { verifyToken } from "../middleware/auth.js";
import { validateBody, validateParams } from "../middleware/validate.js";
import {
  createBranchController,
  deleteBranchController,
  getBranchDetailController,
  getBranchCapacityController,
  getBranchController,
  updateBranchController,
} from "../controllers/branchController.js";

import {
  changePasswordSchema,
  createUserSchema,
  emailParamSchema,
  forgetPasswordSchema,
  loginSchema,
  updateUserSchema,
  verifyOtpSchema,
  idParamSchema,
} from "../validation/authValidation.js";
import {
  branchIdParamSchema,
  createBranchSchema,
  updateBranchSchema,
} from "../validation/branchValidation.js";

import { isAdmin } from "../middleware/isAdmin.js";
import { isManager } from "../middleware/isManager.js";
import { adminOrManager } from "../middleware/isAdminOrIsManager.js";
import { allowRoles } from "../middleware/allowRoles.js";

const router = express.Router();

// ----------------- Authentication --------------------------
router.post("/auth", validateBody(loginSchema), loginUserController);
router.post("/forgetPassword", validateBody(forgetPasswordSchema), forgetPassword);
router.post("/verifyOtp/:email", validateParams(emailParamSchema), validateBody(verifyOtpSchema), verifyOtp);
router.post("/changePassword/:email", validateParams(emailParamSchema), validateBody(changePasswordSchema), changePassword);
router.post("/logout", verifyToken, logoutUserController);

// ----------------- Admin Stats --------------------------
router.get("/getAdminStats", verifyToken, isAdmin, getAdminStats);

// ----------------- User Management (Admin Only) --------------------------
router.post("/create-user", verifyToken, adminOrManager, validateBody(createUserSchema), createUserController); // admin and manager
router.get("/all-users", verifyToken, isAdmin, getAllUsersController);
router.put("/update-user/:id", verifyToken, adminOrManager, validateParams(idParamSchema), validateBody(updateUserSchema), updateUserController);
router.delete("/delete-user/:id", verifyToken, adminOrManager, validateParams(idParamSchema), deleteUserController);

// ----------------- Branch Management (Admin Only) --------------------------
router.post("/branch-create", verifyToken, isAdmin, validateBody(createBranchSchema), createBranchController);
router.get("/branch-get", verifyToken, isAdmin, getBranchController);
router.put("/branch-update/:id", verifyToken, isAdmin, validateParams(branchIdParamSchema), validateBody(updateBranchSchema), updateBranchController);
router.delete("/branch-delete/:id", verifyToken, isAdmin, validateParams(branchIdParamSchema), deleteBranchController);
router.get("/branch-capacity", verifyToken, isAdmin, getBranchCapacityController);
router.get("/branch-detail/:id", verifyToken, isAdmin, validateParams(branchIdParamSchema), getBranchDetailController);

// ----------------- Manager Actions --------------------------
router.get("/branch-staff", verifyToken, isManager, getBranchStaffController);
router.get("/getBranchStats", verifyToken, allowRoles("manager", "staff"), getBranchStats);



export default router;
