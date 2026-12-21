import { z } from 'zod';

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM (24-hour) time');

// Treats '' as "not provided"
const emptyToUndef = (schema) =>
  z.preprocess((v) => (v === '' ? undefined : v), schema.optional());

const baseFields = z.object({
  name: z.string().trim().min(3, 'Centre name is required').max(150),
  code: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9-]{3,20}$/, 'Code: 3-20 letters, numbers or hyphens')
    .transform((s) => s.toUpperCase()),
  address: z.string().trim().min(3, 'Address is required').max(300),
  district: z.string().trim().min(2, 'District is required').max(60),
  state: z.string().trim().min(2, 'State is required').max(60),
  pinCode: emptyToUndef(z.string().trim().regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit PIN code')),
  contactPhone: emptyToUndef(
    z.string().trim().regex(/^[0-9+\-\s]{7,15}$/, 'Enter a valid phone number')
  ),
  lat: z.coerce.number({ message: 'Latitude must be a number' }).min(-90).max(90),
  lng: z.coerce.number({ message: 'Longitude must be a number' }).min(-180).max(180),
  openTime: time,
  closeTime: time,
  dailyCapacity: z.coerce.number().int().min(1, 'Daily capacity must be at least 1').max(100000),
  avgProcessingMinutes: z.coerce.number().min(1).max(240),
  status: z.enum(['operational', 'limited', 'closed']),
  closureReason: emptyToUndef(z.string().trim().max(300)),
});

const hoursOk = (d) => !d.openTime || !d.closeTime || d.openTime < d.closeTime;
const hoursMsg = { message: 'Closing time must be after opening time', path: ['closeTime'] };

export const createCentreSchema = baseFields
  .extend({
    openTime: time.default('09:00'),
    closeTime: time.default('17:00'),
    status: z.enum(['operational', 'limited', 'closed']).default('operational'),
    avgProcessingMinutes: z.coerce.number().min(1).max(240).default(10),
    machines: z.coerce.number().int().min(0).max(20).default(0),
  })
  .refine(hoursOk, hoursMsg);

export const updateCentreSchema = baseFields
  .partial()
  .extend({ isActive: z.boolean().optional() })
  .refine(hoursOk, hoursMsg);

export const addMachineSchema = z.object({
  machineCode: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9-]{1,10}$/, 'Machine ID: 1-10 letters, numbers or hyphens'),
  name: z.string().trim().min(2, 'Machine name is required').max(60),
});