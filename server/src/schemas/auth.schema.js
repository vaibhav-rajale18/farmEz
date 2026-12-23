import { z } from 'zod';
import { LANGUAGES } from '../constants/errorCodes.js';

export const phoneRegex = /^[+]?[1-9]\d{9,13}$/;

export const locationSchema = z.object({
  district: z
    .string({ required_error: 'District is required' })
    .trim()
    .min(2, 'District must be at least 2 characters')
    .max(80, 'District must be at most 80 characters'),
  state: z
    .string({ required_error: 'State is required' })
    .trim()
    .min(2, 'State must be at least 2 characters')
    .max(80, 'State must be at most 80 characters'),
});

export const registerSchema = z.object({
  body: z.object({
    name: z
      .string({ required_error: 'Full name is required' })
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(100, 'Name must be at most 100 characters'),
    email: z
      .string({ required_error: 'Email is required' })
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address')
      .max(160, 'Email must be at most 160 characters'),
    phone: z
      .string({ required_error: 'Phone number is required' })
      .trim()
      .transform((val) => val.replace(/[\s()-]/g, ''))
      .refine((val) => phoneRegex.test(val), {
        message: 'Please provide a valid phone number (10-14 digits)',
      }),
    password: z
      .string({ required_error: 'Password is required' })
      .min(8, 'Password must be at least 8 characters')
      .max(72, 'Password must be at most 72 characters')
      .regex(/[A-Za-z]/, 'Password must contain at least one letter')
      .regex(/\d/, 'Password must contain at least one number'),
    // Public registration allows farmer or buyer only; admin is provisioned via seed/internal ops.
    role: z.enum(['farmer', 'buyer'], {
      errorMap: () => ({ message: 'Role must be either farmer or buyer' }),
    }).default('farmer'),
    location: locationSchema,
    landSizeAcres: z.coerce
      .number({ invalid_type_error: 'Land size must be a number' })
      .min(0, 'Land size cannot be negative')
      .max(100000, 'Land size cannot exceed 100,000 acres')
      .default(0),
    preferredLanguage: z
      .enum(LANGUAGES, {
        errorMap: () => ({ message: 'Preferred language must be en, mr, or hi' }),
      })
      .default('en'),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z
      .string({ required_error: 'Email is required' })
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address'),
    password: z
      .string({ required_error: 'Password is required' })
      .min(1, 'Password is required'),
  }),
});
