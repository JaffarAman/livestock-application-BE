import { z } from "zod";
import { objectId, role } from "./common.js";

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  role: role,
});

export const forgetPasswordSchema = z.object({
  email: z.string().email(),
});

export const verifyOtpSchema = z.object({
  otp: z.string().length(6).regex(/^[0-9]+$/),
});

export const changePasswordSchema = z.object({
  newPassword: z.string().min(6),
  confirmPassword: z.string()
}).refine(data => data.newPassword === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"]
});

export const createUserSchema = z.object({
  username: z.string().min(2).max(50),
  email: z.string().email(),
  password: z.string().min(6),
  role: role,
  branchId: z.string().optional()
});

export const updateUserSchema = z.object({
  username: z.string().min(2).max(50).optional(),
  email: z.string().email().optional(),
  password: z.string().min(6).optional().or(z.literal("")),
  role: role.optional(),
  branchId: z.string().optional().or(z.literal("")),
  isActive: z.boolean().optional()
}).refine(data => {
  if (data.role && ['manager', 'staff'].includes(data.role.toLowerCase()) && (!data.branchId || data.branchId === "")) {
    return false;
  }
  return true;
}, {
  message: "Branch ID is required for manager or staff",
  path: ["branchId"]
});

export const emailParamSchema = z.object({
  email: z.string().email(),
});

export const idParamSchema = z.object({
  id: objectId,
});
