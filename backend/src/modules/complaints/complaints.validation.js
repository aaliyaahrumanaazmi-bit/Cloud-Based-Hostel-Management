import { z } from 'zod';

export const createComplaintSchema = z.object({
  title: z.string().min(4).max(120),
  description: z.string().min(8).max(2000),
  category: z
    .enum(['ELECTRICAL', 'PLUMBING', 'CLEANING', 'INTERNET', 'FURNITURE', 'OTHER'])
    .default('OTHER'),
});

export const updateComplaintStatusSchema = z.object({
  status: z.enum(['RAISED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'ESCALATED']),
  resolutionNote: z.string().max(1000).optional(),
  assignedToId: z.string().uuid().optional(),
});
