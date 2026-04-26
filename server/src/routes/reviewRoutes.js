import { Router } from 'express';
import {
  createReviews,
  getItemReviews,
  getUserReviews
} from '../controllers/reviewController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.post('/', createReviews);
router.get('/item/:itemId', getItemReviews);
router.get('/user/:userId', getUserReviews);

export default router;
