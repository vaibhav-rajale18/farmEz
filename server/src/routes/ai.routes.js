import { Router } from 'express';
import {
  createSession,
  deleteSession,
  getSessionWithMessages,
  getStatus,
  listSessions,
  sendMessage,
  setMessageFeedback,
  updateSession,
} from '../controllers/ai.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { aiMessageRateLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import {
  createSessionSchema,
  getSessionSchema,
  messageFeedbackSchema,
  sendMessageSchema,
  sessionIdParamSchema,
  updateSessionSchema,
} from '../schemas/ai.schema.js';

const router = Router();

router.use(requireAuth);

router.get('/status', getStatus);
router.get('/sessions', listSessions);
router.post('/sessions', validate(createSessionSchema), createSession);
router.get('/sessions/:id', validate(getSessionSchema), getSessionWithMessages);
router.patch('/sessions/:id', validate(updateSessionSchema), updateSession);
router.delete('/sessions/:id', validate(sessionIdParamSchema), deleteSession);
router.post(
  '/sessions/:id/messages',
  aiMessageRateLimiter,
  validate(sendMessageSchema),
  sendMessage
);
router.patch('/messages/:id/feedback', validate(messageFeedbackSchema), setMessageFeedback);

export default router;
