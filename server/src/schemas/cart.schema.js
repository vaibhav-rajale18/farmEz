import { z } from 'zod';
import { objectIdSchema } from './catalog.schema.js';

export const addCartItemSchema = z.object({
  body: z.object({
    productId: objectIdSchema,
    quantity: z.coerce
      .number({ invalid_type_error: 'Quantity must be a number' })
      .int('Quantity must be a whole number')
      .min(1, 'Quantity must be at least 1')
      .max(999, 'Quantity cannot exceed 999')
      .default(1),
  }),
});

export const updateCartItemSchema = z.object({
  params: z.object({
    productId: objectIdSchema,
  }),
  body: z.object({
    quantity: z.coerce
      .number({ invalid_type_error: 'Quantity must be a number' })
      .int('Quantity must be a whole number')
      .min(1, 'Quantity must be at least 1')
      .max(999, 'Quantity cannot exceed 999'),
  }),
});

export const cartProductParamSchema = z.object({
  params: z.object({
    productId: objectIdSchema,
  }),
});
