import { Router } from 'express';
import { getUserStats, updateMe } from '../controllers/user.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { updateMeSchema } from '../schemas/user.schema.js';

const router = Router();

router.patch('/me', requireAuth, validate(updateMeSchema), updateMe);
router.get('/stats', requireAuth, requireRole('admin'), getUserStats);

export default router;
