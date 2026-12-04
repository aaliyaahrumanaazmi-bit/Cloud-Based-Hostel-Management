import { z } from 'zod';

export const createMenuSchema = z.object({
  date: z.string().min(8),
  mealType: z.enum(['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER']),
  items: z.string().min(3).max(500),
  calories: z.coerce.number().int().positive().optional(),
});

export const optInSchema = z.object({
  menuId: z.string().uuid(),
  optedIn: z.boolean(),
});

export const feedbackSchema = z.object({
  menuId: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().max(500).optional(),
});

export const wastageSchema = z.object({
  date: z.string().min(8),
  mealType: z.enum(['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER']),
  preparedKg: z.coerce.number().positive(),
  wastedKg: z.coerce.number().min(0),
  remarks: z.string().max(300).optional(),
});
