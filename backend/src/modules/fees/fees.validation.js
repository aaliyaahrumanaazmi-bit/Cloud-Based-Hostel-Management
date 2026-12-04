import { z } from 'zod';

export const createFeeSchema = z.object({
  studentId: z.string().uuid(),
  semester: z.string().min(2).max(50),
  amount: z.coerce.number().positive(),
  dueDate: z.string().datetime().or(z.string().min(8)),
});

export const verifyPaymentSchema = z.object({
  razorpayOrderId: z.string().min(4),
  razorpayPaymentId: z.string().min(4),
  razorpaySignature: z.string().min(4),
});
