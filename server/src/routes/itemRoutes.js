import { Router } from 'express';
import {
  approveItem,
  createItem,
  deleteItem,
  getFeaturedItems,
  getItemBookings,
  getItemById,
  getItemReviews,
  getRecommendedItems,
  listItems,
  listNearbyItems,
  removeFavorite,
  toggleFavorite,
  updateItem
} from '../controllers/itemController.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/admin.js';
import { upload } from '../middleware/upload.js';

const router = Router();

router.use(optionalAuth);

router.get('/featured', getFeaturedItems);
router.get('/recommendations', requireAuth, getRecommendedItems);
router.get('/nearby', listNearbyItems);
router.get('/:id/bookings', getItemBookings);
router.get('/:id/reviews', getItemReviews);
router.get('/:id', getItemById);
router.get('/', listItems);

router.post('/', requireAuth, upload.array('images', 8), createItem);
router.patch('/:id', requireAuth, upload.array('images', 8), updateItem);
router.delete('/:id', requireAuth, deleteItem);
router.patch('/:id/favorite', requireAuth, toggleFavorite);
router.delete('/:id/favorite', requireAuth, removeFavorite);
router.patch('/:id/approval', requireAuth, requireAdmin, approveItem);

export default router;
