import { z } from 'zod';
import { ORDER_STATUSES, PAYMENT_METHODS } from '../models/Order.js';
import { objectIdSchema } from './catalog.schema.js';

const pincodeRegex = /^[1-9]\d{5}$/;
const phoneRegex = /^[+]?[1-9]\d{9,13}$/;

export const createOrderSchema = z.object({
  body: z.object({
    shippingAddress: z.object({
      fullName: z.string().trim().min(2, 'Full name is required').max(100),
      phone: z
        .string()
        .trim()
        .transform((v) => v.replace(/[\s()-]/g, ''))
        .refine((v) => phoneRegex.test(v), 'Enter a valid phone number'),
      addressLine: z.string().trim().min(5, 'Enter a complete street/village address').max(240),
      district: z.string().trim().min(2, 'District is required').max(80),
      state: z.string().trim().min(2, 'State is required').max(80),
      pincode: z
        .string()
        .trim()
        .refine((v) => pincodeRegex.test(v), 'Enter a valid 6-digit Indian pincode'),
    }),
    paymentMethod: z.enum(PAYMENT_METHODS, {
      errorMap: () => ({ message: 'Payment method must be cod or upi' }),
    }),
    upiId: z.string().trim().max(100).optional(),
  }),
});

export const listOrdersSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
    status: z.enum(ORDER_STATUSES).optional(),
  }),
});

export const orderIdParamSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
});

export const updateOrderStatusSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
  body: z.object({
    status: z.enum(ORDER_STATUSES, {
      errorMap: () => ({ message: 'Invalid order status' }),
    }),
    note: z.string().trim().max(240).optional().default(''),
  }),
});
