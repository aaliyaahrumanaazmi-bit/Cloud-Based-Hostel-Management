import { z } from 'zod';

export const createStudentSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(6).default('Student@123'),
  phone: z.string().min(7).max(20).optional(),
  rollNumber: z.string().min(2).max(30),
  branch: z.string().min(2).max(50),
  year: z.coerce.number().int().min(1).max(5),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).default('MALE'),
  guardianName: z.string().min(2),
  guardianEmail: z.string().email(),
  guardianPhone: z.string().min(7).max(20),
  sleepSchedule: z.enum(['EARLY_BIRD', 'NIGHT_OWL', 'FLEXIBLE']).default('FLEXIBLE'),
  studyHabit: z.enum(['QUIET', 'GROUP_STUDY', 'MUSIC_OK']).default('QUIET'),
  cleanlinessLevel: z.coerce.number().int().min(1).max(5).default(4),
});

export const updateStudentSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  phone: z.string().min(7).max(20).optional(),
  branch: z.string().min(2).max(50).optional(),
  year: z.coerce.number().int().min(1).max(5).optional(),
  guardianName: z.string().min(2).optional(),
  guardianEmail: z.string().email().optional(),
  guardianPhone: z.string().min(7).max(20).optional(),
  sleepSchedule: z.enum(['EARLY_BIRD', 'NIGHT_OWL', 'FLEXIBLE']).optional(),
  studyHabit: z.enum(['QUIET', 'GROUP_STUDY', 'MUSIC_OK']).optional(),
  cleanlinessLevel: z.coerce.number().int().min(1).max(5).optional(),
});
