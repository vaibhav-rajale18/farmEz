import { Router } from 'express';
import {
  getCompare,
  getCrops,
  getPrices,
  getTrends,
} from '../controllers/mandi.controller.js';
import { validate } from '../middleware/validate.js';
import {
  mandiCompareQuerySchema,
  mandiPricesQuerySchema,
  mandiTrendsQuerySchema,
} from '../schemas/mandi.schema.js';

const router = Router();

router.get('/crops', getCrops);
router.get('/prices', validate(mandiPricesQuerySchema), getPrices);
router.get('/trends', validate(mandiTrendsQuerySchema), getTrends);
router.get('/compare', validate(mandiCompareQuerySchema), getCompare);

export default router;
