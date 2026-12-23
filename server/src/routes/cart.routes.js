import { Router } from 'express';
import {
  addCartItem,
  clearCart,
  getCart,
  removeCartItem,
  updateCartItem,
} from '../controllers/cart.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  addCartItemSchema,
  cartProductParamSchema,
  updateCartItemSchema,
} from '../schemas/cart.schema.js';

const router = Router();

router.use(requireAuth);

router.get('/', getCart);
router.post('/items', validate(addCartItemSchema), addCartItem);
router.patch('/items/:productId', validate(updateCartItemSchema), updateCartItem);
router.delete('/items/:productId', validate(cartProductParamSchema), removeCartItem);
router.delete('/clear', clearCart);

export default router;
