import { z } from 'zod';

export const createBlockSchema = z.object({
  name: z.string().min(2).max(50),
  genderType: z.enum(['MALE', 'FEMALE', 'OTHER']).default('MALE'),
  totalFloors: z.coerce.number().int().min(1).max(20).default(3),
  wardenName: z.string().optional(),
});

export const createRoomSchema = z.object({
  blockId: z.string().uuid(),
  roomNumber: z.string().min(1).max(20),
  floor: z.coerce.number().int().min(0).max(20).default(1),
  capacity: z.coerce.number().int().min(1).max(6).default(2),
  roomType: z.enum(['SINGLE', 'DOUBLE', 'TRIPLE']).default('DOUBLE'),
  monthlyRent: z.coerce.number().positive().default(6500),
});

export const allocateRoomSchema = z.object({
  studentId: z.string().uuid(),
  roomId: z.string().uuid(),
  matchScore: z.number().min(0).max(100).optional(),
});
