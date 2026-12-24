import { z } from 'zod';

const optionalIsoDate = z
  .string()
  .trim()
  .refine((v) => !Number.isNaN(Date.parse(v)), 'Provide a valid ISO date')
  .optional();

export const mandiPricesQuerySchema = z.object({
  query: z.object({
    cropName: z.string().trim().max(80).optional(),
    district: z.string().trim().max(80).optional(),
    state: z.string().trim().max(80).optional(),
    startDate: optionalIsoDate,
    endDate: optionalIsoDate,
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    sort: z
      .enum(['date_desc', 'date_asc', 'modal_desc', 'modal_asc'])
      .default('date_desc'),
  }),
});

export const mandiTrendsQuerySchema = z.object({
  query: z.object({
    cropName: z.string().trim().max(80).optional(),
    district: z.string().trim().max(80).optional(),
    state: z.string().trim().max(80).optional(),
    period: z.enum(['7d', '30d', '90d']).default('30d'),
  }),
});

export const mandiCompareQuerySchema = z.object({
  query: z.object({
    cropName: z.string().trim().min(1, 'cropName is required').max(80),
  }),
});
