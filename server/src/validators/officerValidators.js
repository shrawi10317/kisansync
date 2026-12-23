import { z } from 'zod';

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM (24-hour) time');
const centreId = z.string().length(24, 'Invalid centre');

export const centreIdSchema = z.object({ centreId });

export const queueActionSchema = z.object({
  action: z.enum(['arrive', 'start', 'pause', 'complete', 'missed', 'cancel']),
});

export const machineUpdateSchema = z
  .object({
    status: z.enum(['operational', 'unavailable', 'maintenance']),
    breakdownReason: z.string().trim().max(300).optional(),
  })
  .refine((d) => d.status === 'operational' || (d.breakdownReason && d.breakdownReason.length > 0), {
    message: 'A reason is required when a machine is not operational',
    path: ['breakdownReason'],
  });

export const staffSchema = z
  .object({
    centreId,
    totalStaff: z.coerce.number().int().min(0).max(200),
    availableStaff: z.coerce.number().int().min(0).max(200),
    shift: z.string().trim().max(60).optional(),
    note: z.string().trim().max(300).optional(),
  })
  .refine((d) => d.availableStaff <= d.totalStaff, {
    message: 'Available staff cannot exceed total staff',
    path: ['availableStaff'],
  });

export const capacitySchema = z
  .object({
    dailyCapacity: z.coerce.number().int().min(1).max(100000).optional(),
    openTime: time.optional(),
    closeTime: time.optional(),
    avgProcessingMinutes: z.coerce.number().min(1).max(240).optional(),
    status: z.enum(['operational', 'limited', 'closed']).optional(),
    closureReason: z.string().trim().max(300).optional(),
  })
  .refine((d) => Object.values(d).some((v) => v !== undefined), { message: 'Nothing to update' });