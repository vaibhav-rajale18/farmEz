import { Router } from 'express';
import {
  createExpense,
  createRevenue,
  deleteExpense,
  deleteRevenue,
  getFinanceSummary,
  listExpenses,
  listRevenues,
  syncDealsToRevenue,
  updateExpense,
} from '../controllers/finance.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createExpenseSchema,
  createRevenueSchema,
  financeFilterQuerySchema,
  financeIdParamSchema,
  updateExpenseSchema,
} from '../schemas/finance.schema.js';

const router = Router();

router.use(requireAuth);

router.get('/summary', validate(financeFilterQuerySchema), getFinanceSummary);

router.get('/expenses', validate(financeFilterQuerySchema), listExpenses);
router.post('/expenses', validate(createExpenseSchema), createExpense);
router.patch('/expenses/:id', validate(updateExpenseSchema), updateExpense);
router.delete('/expenses/:id', validate(financeIdParamSchema), deleteExpense);

router.get('/revenues', validate(financeFilterQuerySchema), listRevenues);
router.post('/revenues', validate(createRevenueSchema), createRevenue);
router.post('/revenues/sync-deals', syncDealsToRevenue);
router.delete('/revenues/:id', validate(financeIdParamSchema), deleteRevenue);

export default router;
