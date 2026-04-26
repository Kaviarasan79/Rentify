import { Router } from 'express';
import { getCurrentUser, updateMe } from '../controllers/authController.js';
import { getMyFavorites, getUserById } from '../controllers/userController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/me', requireAuth, getCurrentUser);
router.patch('/me', requireAuth, updateMe);
router.get('/me/favorites', requireAuth, getMyFavorites);
router.get('/:id', getUserById);

export default router;
