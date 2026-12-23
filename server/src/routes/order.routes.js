import { Router } from 'express';
import {
  createOrder,
  getOrderById,
  listOrders,
  updateOrderStatus,
} from '../controllers/order.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createOrderSchema,
  listOrdersSchema,
  orderIdParamSchema,
  updateOrderStatusSchema,
} from '../schemas/order.schema.js';

const router = Router();

router.use(requireAuth);

router.post('/', validate(createOrderSchema), createOrder);
router.get('/', validate(listOrdersSchema), listOrders);
router.get('/:id', validate(orderIdParamSchema), getOrderById);
router.patch(
  '/:id/status',
  requireRole('admin'),
  validate(updateOrderStatusSchema),
  updateOrderStatus
);

export default router;
