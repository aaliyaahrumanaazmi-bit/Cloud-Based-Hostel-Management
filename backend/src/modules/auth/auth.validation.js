import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  // Optional role selector from the Login UI to ensure users sign into their intended portal
  role: z.enum(['ADMIN', 'WARDEN', 'STUDENT', 'MESS_STAFF']).optional(),
});

export const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(6).max(100),
  role: z.enum(['ADMIN', 'WARDEN', 'STUDENT', 'MESS_STAFF']).default('STUDENT'),
  phone: z.string().min(7).max(20).optional(),
  // Optional student details when registering a student
  rollNumber: z.string().min(2).max(30).optional(),
  branch: z.string().min(2).max(50).optional(),
  year: z.coerce.number().int().min(1).max(5).optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  guardianName: z.string().optional(),
  guardianEmail: z.string().email().optional(),
  guardianPhone: z.string().optional(),
});
