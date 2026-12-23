import { z } from 'zod';
import {
  PRODUCE_CATEGORIES,
  PRODUCE_GRADES,
  PRODUCE_STATUSES,
  PRODUCE_UNITS,
} from '../models/ProduceListing.js';
import { objectIdSchema } from './catalog.schema.js';

export const listProduceSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(48).default(12),
    q: z.string().trim().max(120).optional(),
    category: z.enum(PRODUCE_CATEGORIES).optional(),
    state: z.string().trim().max(80).optional(),
    district: z.string().trim().max(80).optional(),
    status: z.enum(PRODUCE_STATUSES).optional(),
    mine: z
      .enum(['true', 'false'])
      .optional()
      .transform((v) => v === 'true'),
    sort: z
      .enum(['newest', 'price_asc', 'price_desc', 'qty_desc'])
      .default('newest'),
  }),
});

export const produceIdParamSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
});

export const createProduceSchema = z.object({
  body: z.object({
    cropName: z.string().trim().min(2, 'Crop name is required').max(100),
    variety: z.string().trim().max(80).optional().default(''),
    category: z.enum(PRODUCE_CATEGORIES, {
      errorMap: () => ({ message: 'Select a valid crop category' }),
    }),
    quantity: z.coerce
      .number({ invalid_type_error: 'Quantity must be a number' })
      .positive('Quantity must be greater than 0')
      .max(100000, 'Quantity is too large'),
    unit: z.enum(PRODUCE_UNITS).default('quintal'),
    expectedPricePerUnit: z.coerce
      .number({ invalid_type_error: 'Expected price must be a number' })
      .min(1, 'Expected price must be at least 1')
      .max(10000000),
    grade: z.enum(PRODUCE_GRADES).default('A'),
    harvestDate: z.coerce.date({
      errorMap: () => ({ message: 'Provide a valid harvest date' }),
    }),
    location: z.object({
      district: z.string().trim().min(2, 'District is required').max(80),
      state: z.string().trim().min(2, 'State is required').max(80),
    }),
    description: z.string().trim().max(1000).optional().default(''),
    images: z.array(z.string().trim().max(400)).max(5).optional().default([]),
  }),
});

export const updateProduceSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
  body: z
    .object({
      cropName: z.string().trim().min(2).max(100).optional(),
      variety: z.string().trim().max(80).optional(),
      category: z.enum(PRODUCE_CATEGORIES).optional(),
      quantity: z.coerce.number().positive().max(100000).optional(),
      availableQty: z.coerce.number().min(0).max(100000).optional(),
      unit: z.enum(PRODUCE_UNITS).optional(),
      expectedPricePerUnit: z.coerce.number().min(1).max(10000000).optional(),
      grade: z.enum(PRODUCE_GRADES).optional(),
      harvestDate: z.coerce.date().optional(),
      location: z
        .object({
          district: z.string().trim().min(2).max(80),
          state: z.string().trim().min(2).max(80),
        })
        .optional(),
      description: z.string().trim().max(1000).optional(),
      images: z.array(z.string().trim().max(400)).max(5).optional(),
      status: z.enum(PRODUCE_STATUSES).optional(),
    })
    .strict()
    .refine((d) => Object.keys(d).length > 0, {
      message: 'Provide at least one field to update',
    }),
});

export const createOfferSchema = z.object({
  body: z.object({
    listingId: objectIdSchema,
    offeredPricePerUnit: z.coerce
      .number({ invalid_type_error: 'Offered price must be a number' })
      .min(1, 'Offered price must be at least 1'),
    quantity: z.coerce
      .number({ invalid_type_error: 'Quantity must be a number' })
      .positive('Quantity must be greater than 0'),
    message: z.string().trim().max(500).optional().default(''),
  }),
});

export const listOffersSchema = z.object({
  query: z.object({
    box: z.enum(['sent', 'received']).default('received'),
    status: z.enum(['pending', 'accepted', 'rejected', 'countered', 'cancelled']).optional(),
  }),
});

export const respondOfferSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
  body: z
    .object({
      action: z.enum(['accept', 'reject', 'counter', 'cancel'], {
        errorMap: () => ({ message: 'Action must be accept, reject, counter, or cancel' }),
      }),
      counterPricePerUnit: z.coerce.number().min(1).optional(),
      counterNote: z.string().trim().max(500).optional().default(''),
    })
    .superRefine((data, ctx) => {
      if (data.action === 'counter' && !data.counterPricePerUnit) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['counterPricePerUnit'],
          message: 'Counter price per unit is required when countering an offer',
        });
      }
    }),
});

export const dealIdParamSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
});
