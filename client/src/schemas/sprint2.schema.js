import { z } from 'zod';

const pincodeRegex = /^[1-9]\d{5}$/;
const phoneRegex = /^[+]?[1-9]\d{9,13}$/;

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Select a rating').max(5),
  title: z.string().trim().max(120, 'Title is too long').optional().default(''),
  comment: z
    .string()
    .trim()
    .min(5, 'Write at least 5 characters')
    .max(1000, 'Comment is too long'),
});

export const checkoutSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter recipient full name').max(100),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s()-]/g, ''))
    .refine((v) => phoneRegex.test(v), 'Enter a valid 10-14 digit phone number'),
  addressLine: z
    .string()
    .trim()
    .min(5, 'Enter village, road, or landmark details')
    .max(240),
  district: z.string().trim().min(2, 'District is required').max(80),
  state: z.string().trim().min(2, 'State is required').max(80),
  pincode: z
    .string()
    .trim()
    .refine((v) => pincodeRegex.test(v), 'Enter a valid 6-digit pincode'),
  paymentMethod: z.enum(['cod', 'upi']),
  upiId: z.string().trim().optional().default(''),
});

export const produceSchema = z.object({
  cropName: z.string().trim().min(2, 'Crop name is required').max(100),
  variety: z.string().trim().max(80).optional().default(''),
  category: z.enum([
    'grains',
    'oilseeds',
    'vegetables',
    'fruits',
    'pulses',
    'cash_crops',
    'spices',
  ]),
  quantity: z.coerce
    .number({ invalid_type_error: 'Enter a valid quantity' })
    .positive('Quantity must be greater than 0'),
  unit: z.enum(['kg', 'quintal', 'tonne', 'crate', 'bag']),
  expectedPricePerUnit: z.coerce
    .number({ invalid_type_error: 'Enter a valid price' })
    .min(1, 'Price must be at least ₹1'),
  grade: z.enum(['A+', 'A', 'B', 'FAQ']),
  harvestDate: z.string().min(1, 'Select harvest date'),
  district: z.string().trim().min(2, 'District is required').max(80),
  state: z.string().trim().min(2, 'State is required').max(80),
  description: z.string().trim().max(1000).optional().default(''),
});

export const offerSchema = z.object({
  offeredPricePerUnit: z.coerce
    .number({ invalid_type_error: 'Enter a valid offer price' })
    .min(1, 'Price must be at least ₹1'),
  quantity: z.coerce
    .number({ invalid_type_error: 'Enter a valid quantity' })
    .positive('Quantity must be greater than 0'),
  message: z.string().trim().max(500).optional().default(''),
});
