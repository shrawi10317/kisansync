import { z } from 'zod';

const mobile = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number');

const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(64, 'Password must be at most 64 characters')
  .regex(/[a-z]/, 'Password needs a lowercase letter')
  .regex(/[A-Z]/, 'Password needs an uppercase letter')
  .regex(/\d/, 'Password needs a number');

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name is required').max(100),
    mobile,
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Enter a valid email address')
      .optional()
      .or(z.literal('').transform(() => undefined)),
    password,
    confirmPassword: z.string(),
    address: z.string().trim().min(3, 'Address is required').max(300),
    state: z.string().trim().min(2, 'State is required'),
    district: z.string().trim().min(2, 'District is required'),
    village: z.string().trim().min(2, 'Village is required'),
    pinCode: z.string().trim().regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit PIN code'),
    farmerRefNumber: z
      .string()
      .trim()
      .max(30)
      .optional()
      .or(z.literal('').transform(() => undefined)),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Mobile number or email is required'),
  password: z.string().min(1, 'Password is required'),
});