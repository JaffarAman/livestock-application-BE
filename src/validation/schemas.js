import { z } from 'zod';

export const createBatchSchema = z.object({
  body: z.object({
    BatchNum: z.string().min(1, "Batch Number is required"),
    TotalAnimals: z.number().int().min(1, "Total Animals must be a positive integer"),
    Category: z.enum(['cow', 'goat'], {
      errorMap: () => ({ message: "Category must be either 'cow' or 'goat'" })
    }),
    ArrivalDate: z.string().optional()
  })
});

export const createAllocationSchema = z.object({
  body: z.object({
    batchId: z.string().min(1, "Batch ID is required"),
    branchId: z.string().min(1, "Branch ID is required"),
    quantity: z.number().int().min(1, "Quantity must be a positive integer")
  })
});

export const receiveAnimalsSchema = z.object({
  body: z.object({
    receivedAnimals: z.number().int().min(1, "Received animals must be a positive integer"),
    status: z.enum(['Pending', 'Received']).optional()
  }),
  params: z.object({
    allocationId: z.string().min(1, "Allocation ID is required")
  })
});

export const createSlaughterSchema = z.object({
  body: z.object({
    animalType: z.enum(['cow', 'goat'], {
      errorMap: () => ({ message: "Animal Type must be either 'cow' or 'goat'" })
    }),
    count: z.number().int().min(1, "Count must be a positive integer"),
    meatWeight: z.number().min(0, "Meat weight cannot be negative").optional(),
    skinsCount: z.number().int().min(0, "Skins count cannot be negative").optional(),
    payeCount: z.number().int().min(0, "Paye count cannot be negative").optional()
  })
});

export const createProcessingSchema = z.object({
  body: z.object({
    meatWeight: z.number().min(0.01, "Meat weight must be greater than 0"),
    skins: z.number().int().min(0, "Skins cannot be negative"),
    paye: z.number().int().min(0, "Paye cannot be negative")
  }),
  params: z.object({
    slaughterId: z.string().min(1, "Slaughter ID is required")
  })
});

export const createUserSchema = z.object({
  body: z.object({
    username: z.string().min(3, "Username must be at least 3 characters").max(50, "Username too long"),
    email: z.string().email("Invalid email format"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    role: z.enum(['admin', 'manager', 'staff']),
    branchId: z.string().optional()
  }).refine((data) => {
    if ((data.role === 'manager' || data.role === 'staff') && !data.branchId) {
      return false;
    }
    return true;
  }, {
    message: "Branch ID is required for manager or staff",
    path: ["branchId"]
  })
});
