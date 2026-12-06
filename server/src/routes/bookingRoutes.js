import { Router } from 'express';
import {
  cancelBooking,
  createBooking,
  getBookingById,
  getMyBookings,
  getOwnerBookings,
  updateBookingStatus,
  getDeliveryQuote,
  getDeliveryTracking
} from '../controllers/bookingController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.post('/', createBooking);
router.get('/me', getMyBookings);
router.get('/owner', getOwnerBookings);
router.get('/delivery/quote', getDeliveryQuote);
router.get('/:id/delivery/tracking', getDeliveryTracking);
router.get('/:id', getBookingById);
router.patch('/:id/status', updateBookingStatus);
router.post('/:id/cancel', cancelBooking);

export default router;
