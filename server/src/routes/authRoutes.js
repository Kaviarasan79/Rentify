import { Router } from 'express';
import {
  getCurrentUser,
  login,
  register,
  updateMe
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', requireAuth, getCurrentUser);
router.patch('/me', requireAuth, updateMe);

export default router;
