import { z } from 'zod';
import { LANGUAGES } from '../constants/errorCodes.js';
import { locationSchema, phoneRegex } from './auth.schema.js';

export const updateMeSchema = z.object({
  body: z
    .object({
      name: z
        .string()
        .trim()
        .min(2, 'Name must be at least 2 characters')
        .max(100, 'Name must be at most 100 characters')
        .optional(),
      phone: z
        .string()
        .trim()
        .transform((val) => val.replace(/[\s()-]/g, ''))
        .refine((val) => phoneRegex.test(val), {
          message: 'Please provide a valid phone number (10-14 digits)',
        })
        .optional(),
      location: locationSchema.optional(),
      landSizeAcres: z.coerce
        .number({ invalid_type_error: 'Land size must be a number' })
        .min(0, 'Land size cannot be negative')
        .max(100000, 'Land size cannot exceed 100,000 acres')
        .optional(),
      preferredLanguage: z
        .enum(LANGUAGES, {
          errorMap: () => ({ message: 'Preferred language must be en, mr, or hi' }),
        })
        .optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'Provide at least one profile field to update',
    }),
});
