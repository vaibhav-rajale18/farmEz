import { Router } from 'express';
import {
  createOffer,
  listOffers,
  respondToOffer,
} from '../controllers/offer.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createOfferSchema,
  listOffersSchema,
  respondOfferSchema,
} from '../schemas/exchange.schema.js';

const router = Router();

router.use(requireAuth);

router.post('/', requireRole('buyer', 'admin'), validate(createOfferSchema), createOffer);
router.get('/', validate(listOffersSchema), listOffers);
router.patch('/:id/respond', validate(respondOfferSchema), respondToOffer);

export default router;
