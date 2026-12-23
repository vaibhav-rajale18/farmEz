import { z } from 'zod';

const phoneRegex = /^[+]?[1-9]\d{9,13}$/;

export const locationSchema = z.object({
  district: z
    .string()
    .trim()
    .min(2, 'District must be at least 2 characters')
    .max(80, 'District must be at most 80 characters'),
  state: z
    .string()
    .trim()
    .min(2, 'Please select or enter your state')
    .max(80, 'State must be at most 80 characters'),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(100, 'Name must be at most 100 characters'),
    email: z.string().trim().toLowerCase().email('Enter a valid email address'),
    phone: z
      .string()
      .trim()
      .transform((val) => val.replace(/[\s()-]/g, ''))
      .refine((val) => phoneRegex.test(val), {
        message: 'Enter a valid 10-14 digit phone number',
      }),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(72, 'Password must be at most 72 characters')
      .regex(/[A-Za-z]/, 'Include at least one letter')
      .regex(/\d/, 'Include at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    role: z.enum(['farmer', 'buyer']),
    district: locationSchema.shape.district,
    state: locationSchema.shape.state,
    landSizeAcres: z.coerce
      .number({ invalid_type_error: 'Enter a valid number' })
      .min(0, 'Land size cannot be negative')
      .max(100000, 'Land size is too large')
      .default(0),
    preferredLanguage: z.enum(['en', 'mr', 'hi']).default('en'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be at most 100 characters'),
  phone: z
    .string()
    .trim()
    .transform((val) => val.replace(/[\s()-]/g, ''))
    .refine((val) => phoneRegex.test(val), {
      message: 'Enter a valid 10-14 digit phone number',
    }),
  district: locationSchema.shape.district,
  state: locationSchema.shape.state,
  landSizeAcres: z.coerce
    .number({ invalid_type_error: 'Enter a valid number' })
    .min(0, 'Land size cannot be negative')
    .max(100000, 'Land size is too large'),
  preferredLanguage: z.enum(['en', 'mr', 'hi']),
});

export const extractFieldErrors = (zodError) => {
  const fieldErrors = {};
  for (const issue of zodError.issues) {
    const key = issue.path[0];
    if (key && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
};
