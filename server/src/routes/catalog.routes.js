import { Router } from 'express';
import {
  getProductBySlug,
  listCategories,
  listProductReviews,
  listProducts,
  upsertProductReview,
} from '../controllers/catalog.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  listProductsSchema,
  listReviewsSchema,
  productSlugSchema,
  upsertReviewSchema,
} from '../schemas/catalog.schema.js';

export const categoriesRouter = Router();
categoriesRouter.get('/', listCategories);

export const productsRouter = Router();
productsRouter.get('/', validate(listProductsSchema), listProducts);
productsRouter.get('/:id/reviews', validate(listReviewsSchema), listProductReviews);
productsRouter.post('/:id/reviews', requireAuth, validate(upsertReviewSchema), upsertProductReview);
productsRouter.get('/:slug', validate(productSlugSchema), getProductBySlug);
