import { z } from 'zod';

const objectIdRegex = /^[a-fA-F0-9]{24}$/;
export const objectIdSchema = z.string().regex(objectIdRegex, 'Invalid identifier format');

export const listProductsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(48).default(12),
    q: z.string().trim().max(120).optional(),
    category: z.string().trim().max(100).optional(),
    crop: z.string().trim().max(60).optional(),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
    sort: z
      .enum(['newest', 'price_asc', 'price_desc', 'rating'])
      .default('newest'),
  }),
});

export const productSlugSchema = z.object({
  params: z.object({
    slug: z.string().trim().min(1).max(180),
  }),
});

export const productIdParamSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
});

export const listReviewsSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  }),
});

export const upsertReviewSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
  body: z.object({
    rating: z.coerce
      .number({ invalid_type_error: 'Rating must be a number between 1 and 5' })
      .int('Rating must be a whole number')
      .min(1, 'Rating must be at least 1')
      .max(5, 'Rating cannot exceed 5'),
    title: z.string().trim().max(120).optional().default(''),
    comment: z
      .string({ required_error: 'Review comment is required' })
      .trim()
      .min(5, 'Comment must be at least 5 characters')
      .max(1000, 'Comment must be at most 1000 characters'),
  }),
});
