import { Router } from 'express';
import { getWeatherByDistrict } from '../services/weatherService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const district = String(req.query.district || 'Nashik').trim().slice(0, 80);
    const data = await getWeatherByDistrict(district);
    res.status(200).json({ success: true, data });
  })
);

export default router;
