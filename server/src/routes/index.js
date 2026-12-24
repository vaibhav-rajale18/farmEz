import { Router } from 'express';
import aiRoutes from './ai.routes.js';
import authRoutes from './auth.routes.js';
import cartRoutes from './cart.routes.js';
import { categoriesRouter, productsRouter } from './catalog.routes.js';
import dealRoutes from './deal.routes.js';
import financeRoutes from './finance.routes.js';
import healthRoutes from './health.routes.js';
import mandiRoutes from './mandi.routes.js';
import offerRoutes from './offer.routes.js';
import orderRoutes from './order.routes.js';
import produceRoutes from './produce.routes.js';
import userRoutes from './user.routes.js';
import weatherRoutes from './weather.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/categories', categoriesRouter);
router.use('/products', productsRouter);
router.use('/cart', cartRoutes);
router.use('/orders', orderRoutes);
router.use('/produce', produceRoutes);
router.use('/offers', offerRoutes);
router.use('/deals', dealRoutes);
router.use('/ai', aiRoutes);
router.use('/mandi', mandiRoutes);
router.use('/weather', weatherRoutes);
router.use('/finances', financeRoutes);

export default router;
