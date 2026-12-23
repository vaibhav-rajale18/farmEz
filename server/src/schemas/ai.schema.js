import { z } from 'zod';
import { LANGUAGES } from '../constants/errorCodes.js';
import { objectIdSchema } from './catalog.schema.js';

export const sessionIdParamSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
});

export const createSessionSchema = z.object({
  body: z
    .object({
      title: z.string().trim().min(1).max(120).optional(),
      language: z.enum(LANGUAGES).optional(),
      cropContext: z.string().trim().max(60).optional().default(''),
    })
    .default({}),
});

export const getSessionSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  }),
});

export const updateSessionSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
  body: z
    .object({
      title: z.string().trim().min(1, 'Title cannot be empty').max(120).optional(),
      language: z.enum(LANGUAGES).optional(),
      cropContext: z.string().trim().max(60).optional(),
    })
    .strict()
    .refine((d) => Object.keys(d).length > 0, {
      message: 'Provide at least one field to update',
    }),
});

export const sendMessageSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
  body: z.object({
    content: z
      .string({ required_error: 'Message cannot be empty' })
      .trim()
      .min(1, 'Message cannot be empty')
      .max(2000, 'Message must be at most 2000 characters'),
    language: z.enum(LANGUAGES).optional(),
    cropContext: z.string().trim().max(60).optional(),
  }),
});

export const messageFeedbackSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
  body: z.object({
    feedback: z.enum(['up', 'down']).nullable(),
  }),
});
