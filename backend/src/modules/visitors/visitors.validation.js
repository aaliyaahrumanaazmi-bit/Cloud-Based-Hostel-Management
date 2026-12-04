
import { z } from 'zod';

export const createVisitorSchema = z.object({
  visitorName: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(10).max(15),
  purpose: z.string().trim().min(3).max(500),
  visitDate: z.coerce.date(),
});

export const updateVisitorStatusSchema = z.object({
  status: z.enum([
    'APPROVED',
    'REJECTED',
    'INSIDE',
    'COMPLETED',
  ]),
});
