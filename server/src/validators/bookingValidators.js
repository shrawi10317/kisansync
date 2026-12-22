import { z } from 'zod';

export const createBookingSchema = z.object({
  centreId: z.string().length(24, 'Invalid centre'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date'),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Invalid slot time'),
  crop: z.string().trim().min(2, 'Crop is required'),
  variety: z.string().trim().max(60).optional().or(z.literal('').transform(() => undefined)),
  expectedQuantity: z.coerce.number().positive('Quantity must be greater than 0'),
  season: z.enum(['kharif', 'rabi', 'zaid']),
});

export const cancelBookingSchema = z.object({
  reason: z.string().trim().max(200).optional(),
});