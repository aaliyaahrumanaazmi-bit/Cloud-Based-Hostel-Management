import { z } from 'zod';

export const scanQrSchema = z.object({
  qrToken: z.string().min(4),
  direction: z.enum(['ENTRY', 'EXIT']).optional(),
  note: z.string().max(250).optional(),
  // Optional ISO timestamp override useful for demos/testing curfew scenarios
  timestamp: z.string().datetime().optional(),
});
