import { Router } from 'express';
import { getDealById, listDeals } from '../controllers/deal.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { dealIdParamSchema } from '../schemas/exchange.schema.js';

const router = Router();

router.use(requireAuth);

router.get('/', listDeals);
router.get('/:id', validate(dealIdParamSchema), getDealById);

export default router;
