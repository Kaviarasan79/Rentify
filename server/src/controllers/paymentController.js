import Stripe from 'stripe';
import { env } from '../config/env.js';
import { Transaction } from '../models/Transaction.js';
import { Booking } from '../models/Booking.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';
import { createNotification } from '../utils/notifications.js';

const stripe = env.stripeSecretKey ? new Stripe(env.stripeSecretKey) : null;

async function getBookingForPayment(bookingId, userId) {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  if (String(booking.renter) !== String(userId) && String(booking.owner) !== String(userId)) {
    throw new AppError('You do not have access to this booking', 403);
  }

  return booking;
}

export const createPaymentIntent = asyncHandler(async (req, res) => {
  const { bookingId } = req.body;
  const booking = await getBookingForPayment(bookingId, req.user._id);

  if (booking.paymentStatus === 'paid') {
    return res.json({
      provider: 'mock',
      clientSecret: null,
      amount: booking.total,
      currency: 'usd',
      status: 'already_paid'
    });
  }

  const intentProvider = stripe ? 'stripe' : 'mock';

  const transaction = await Transaction.findOneAndUpdate(
    { booking: booking._id },
    {
      $set: {
        booking: booking._id,
        payer: booking.renter,
        payee: booking.owner,
        amount: booking.total,
        platformFee: booking.platformFee,
        ownerPayout: booking.ownerPayout,
        provider: intentProvider,
        status: 'initiated'
      }
    },
    { upsert: true, new: true }
  );

  if (!stripe) {
    return res.json({
      provider: 'mock',
      clientSecret: 'mock_success',
      amount: booking.total,
      currency: 'usd',
      transactionId: transaction._id.toString()
    });
  }

  const intent = await stripe.paymentIntents.create({
    amount: Math.round(booking.total * 100),
    currency: 'usd',
    automatic_payment_methods: { enabled: true },
    metadata: {
      bookingId: booking._id.toString(),
      transactionId: transaction._id.toString()
    }
  });

  transaction.providerRef = intent.id;
  await transaction.save();

  res.json({
    provider: 'stripe',
    clientSecret: intent.client_secret,
    amount: booking.total,
    currency: 'usd',
    transactionId: transaction._id.toString()
  });
});

export const confirmPayment = asyncHandler(async (req, res) => {
  const { bookingId, provider = 'mock', providerRef = '' } = req.body;
  const booking = await getBookingForPayment(bookingId, req.user._id);

  if (booking.paymentStatus === 'paid') {
    const transaction = await Transaction.findOne({ booking: booking._id }).lean();
    return res.json({ booking, transaction, alreadyPaid: true });
  }

  booking.paymentStatus = 'paid';
  booking.paymentProvider = provider;
  booking.status = 'confirmed';
  await booking.save();

  const transaction = await Transaction.findOneAndUpdate(
    { booking: booking._id },
    {
      $set: {
        booking: booking._id,
        payer: booking.renter,
        payee: booking.owner,
        amount: booking.total,
        platformFee: booking.platformFee,
        ownerPayout: booking.ownerPayout,
        provider,
        providerRef,
        status: 'succeeded'
      }
    },
    { upsert: true, new: true }
  );

  await createNotification({
    user: booking.owner,
    type: 'payment-success',
    title: 'Payment received',
    body: `Payment for booking ${booking._id.toString()} is complete.`,
    link: `/bookings/${booking._id}`,
    metadata: { bookingId: booking._id.toString(), transactionId: transaction._id.toString() }
  });

  await createNotification({
    user: booking.renter,
    type: 'payment-success',
    title: 'Payment successful',
    body: `Your booking ${booking._id.toString()} has been paid.`,
    link: `/bookings/${booking._id}`,
    metadata: { bookingId: booking._id.toString(), transactionId: transaction._id.toString() }
  });

  res.json({ booking, transaction });
});
