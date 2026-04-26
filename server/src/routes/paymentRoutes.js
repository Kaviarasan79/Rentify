import { Router } from 'express';
import {
  confirmPayment,
  createPaymentIntent
} from '../controllers/paymentController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.post('/create-intent', createPaymentIntent);
router.post('/confirm', confirmPayment);

export default router;
