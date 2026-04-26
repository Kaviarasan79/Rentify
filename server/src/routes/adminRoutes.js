import { Router } from 'express';
import {
  approveAdminListing,
  getAdminStats,
  listAdminListings,
  listAdminTransactions,
  listAdminUsers,
  updateAdminUser
} from '../controllers/adminController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/admin.js';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/stats', getAdminStats);
router.get('/users', listAdminUsers);
router.patch('/users/:id', updateAdminUser);
router.get('/listings', listAdminListings);
router.patch('/listings/:id/approval', approveAdminListing);
router.get('/transactions', listAdminTransactions);

export default router;
