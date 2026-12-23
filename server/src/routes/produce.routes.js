import { Router } from 'express';
import {
  createProduce,
  deleteProduce,
  getProduceById,
  listProduce,
  updateProduce,
} from '../controllers/produce.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createProduceSchema,
  listProduceSchema,
  produceIdParamSchema,
  updateProduceSchema,
} from '../schemas/exchange.schema.js';

const router = Router();

// Protect list/mine gracefully: if mine=true requires auth; public browse stays open.
const optionalAuthForMine = (req, res, next) => {
  if (req.query.mine === true || req.query.mine === 'true') {
    return requireAuth(req, res, next);
  }
  return next();
};

router.get('/', validate(listProduceSchema), optionalAuthForMine, listProduce);
router.get('/:id', validate(produceIdParamSchema), getProduceById);
router.post(
  '/',
  requireAuth,
  requireRole('farmer', 'admin'),
  validate(createProduceSchema),
  createProduce
);
router.patch('/:id', requireAuth, validate(updateProduceSchema), updateProduce);
router.delete('/:id', requireAuth, validate(produceIdParamSchema), deleteProduce);

export default router;
