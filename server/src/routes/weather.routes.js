import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { getWeatherByDistrict } from '../services/weatherService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const weatherQuerySchema = z.object({
  query: z.object({
    district: z.string().trim().min(1).max(80).default('Nashik'),
  }),
});

router.get(
  '/',
  validate(weatherQuerySchema),
  asyncHandler(async (req, res) => {
    const data = await getWeatherByDistrict(req.query.district);
    res.status(200).json({ success: true, data });
  })
);

export default router;
