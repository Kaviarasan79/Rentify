import { Router } from 'express';
import {
  getThreadMessages,
  getThreads,
  sendThreadMessage
} from '../controllers/chatController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/threads', getThreads);
router.get('/threads/:bookingId/messages', getThreadMessages);
router.post('/threads/:bookingId/messages', sendThreadMessage);

export default router;
