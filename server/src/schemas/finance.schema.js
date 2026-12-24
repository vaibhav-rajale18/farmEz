import { z } from 'zod';
import { EXPENSE_CATEGORIES } from '../models/FarmExpense.js';
import { objectIdSchema } from './catalog.schema.js';

export const financeIdParamSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
});

export const financeFilterQuerySchema = z.object({
  query: z.object({
    season: z.string().trim().max(40).optional(),
    cropName: z.string().trim().max(80).optional(),
    category: z.enum(EXPENSE_CATEGORIES).optional(),
  }),
});

export const createExpenseSchema = z.object({
  body: z.object({
    season: z.string().trim().min(2).max(40).default('Kharif 2026'),
    cropName: z.string().trim().min(2, 'Crop name is required').max(80),
    category: z.enum(EXPENSE_CATEGORIES, {
      errorMap: () => ({ message: 'Select a valid expense category' }),
    }),
    amount: z.coerce
      .number({ invalid_type_error: 'Enter a valid amount' })
      .positive('Amount must be greater than 0'),
    date: z.coerce.date({ errorMap: () => ({ message: 'Provide a valid date' }) }),
    notes: z.string().trim().max(300).optional().default(''),
  }),
});

export const updateExpenseSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
  body: z
    .object({
      season: z.string().trim().min(2).max(40).optional(),
      cropName: z.string().trim().min(2).max(80).optional(),
      category: z.enum(EXPENSE_CATEGORIES).optional(),
      amount: z.coerce.number().positive().optional(),
      date: z.coerce.date().optional(),
      notes: z.string().trim().max(300).optional(),
    })
    .strict()
    .refine((d) => Object.keys(d).length > 0, {
      message: 'Provide at least one field to update',
    }),
});

export const createRevenueSchema = z.object({
  body: z.object({
    season: z.string().trim().min(2).max(40).default('Kharif 2026'),
    cropName: z.string().trim().min(2, 'Crop name is required').max(80),
    quantity: z.coerce.number().positive('Quantity must be greater than 0'),
    unit: z.string().trim().min(1).max(30).default('quintal'),
    pricePerUnit: z.coerce.number().positive('Price per unit must be greater than 0'),
    buyerName: z.string().trim().max(100).optional().default(''),
    date: z.coerce.date({ errorMap: () => ({ message: 'Provide a valid date' }) }),
  }),
});
