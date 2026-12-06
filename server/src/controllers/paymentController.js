import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { Transaction } from '../models/Transaction.js';
import { Booking } from '../models/Booking.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';
import { createNotification } from '../utils/notifications.js';
import { createDelhiveryShipment } from '../services/deliveryService.js';

const razorpayEnabled = Boolean(env.razorpayKeyId && env.razorpayKeySecret);
const mockPaymentsEnabled = process.env.NODE_ENV !== 'production' && !razorpayEnabled;

async function createRazorpayOrder(booking, transaction) {
  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(
        `${env.razorpayKeyId}:${env.razorpayKeySecret}`
      ).toString('base64')}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      amount: Math.round(booking.total * 100),
      currency: 'INR',
      receipt: booking._id.toString(),
      notes: { bookingId: booking._id.toString() }
    })
  });

  const data = await response.json();
  if (!response.ok) {
    throw new AppError(data.error?.description || 'Unable to create Razorpay order', 502);
  }

  transaction.providerRef = data.id;
  transaction.currency = 'INR';
  await transaction.save();
  return data;
}

function isValidRazorpaySignature(orderId, paymentId, signature) {
  if (!env.razorpayKeySecret || !orderId || !paymentId || !signature) return false;
  const expected = crypto
    .createHmac('sha256', env.razorpayKeySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(String(signature));
  return expectedBuffer.length === receivedBuffer.length &&
    crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
}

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
      provider: razorpayEnabled ? 'razorpay' : 'mock',
      clientSecret: null,
      amount: booking.total,
      currency: 'inr',
      status: 'already_paid'
    });
  }

  if (!razorpayEnabled && !mockPaymentsEnabled) {
    throw new AppError('Razorpay credentials are required to accept payments', 503);
  }
  if (booking.total < 1) {
    throw new AppError('Payment amount must be at least ₹1', 400);
  }

  const intentProvider = razorpayEnabled ? 'razorpay' : 'mock';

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
        currency: 'INR',
        status: 'initiated'
      }
    },
    { upsert: true, new: true }
  );

  if (!razorpayEnabled) {
    return res.json({
      provider: 'mock',
      clientSecret: 'mock_success',
      amount: booking.total,
      currency: 'inr',
      transactionId: transaction._id.toString()
    });
  }

  const order = await createRazorpayOrder(booking, transaction);

  res.json({
    provider: 'razorpay',
    keyId: env.razorpayKeyId,
    orderId: order.id,
    amount: order.amount,
    currency: 'inr',
    transactionId: transaction._id.toString()
  });
});

export const confirmPayment = asyncHandler(async (req, res) => {
  const {
    bookingId,
    provider = 'mock',
    providerRef = '',
    razorpay_order_id: razorpayOrderId,
    razorpay_payment_id: razorpayPaymentId,
    razorpay_signature: razorpaySignature
  } = req.body;
  const booking = await getBookingForPayment(bookingId, req.user._id);

  if (booking.paymentStatus === 'paid') {
    const transaction = await Transaction.findOne({ booking: booking._id }).lean();
    return res.json({ booking, transaction, alreadyPaid: true });
  }

  const transactionRecord = await Transaction.findOne({ booking: booking._id });
  if (razorpayEnabled) {
    if (
      provider !== 'razorpay' ||
      !transactionRecord ||
      transactionRecord.providerRef !== razorpayOrderId ||
      !isValidRazorpaySignature(razorpayOrderId, razorpayPaymentId, razorpaySignature)
    ) {
      throw new AppError('Razorpay payment verification failed', 400);
    }
  } else if (!mockPaymentsEnabled || provider !== 'mock') {
    throw new AppError('Razorpay credentials are not configured', 400);
  }

  booking.paymentStatus = 'paid';
  booking.paymentProvider = provider;
  booking.status = 'confirmed';
  if (booking.pickupMethod === 'delivery' && !booking.shipment?.awb) {
    await booking.populate([
      { path: 'item', select: 'title quantity location' },
      { path: 'owner', select: 'name contact location' },
      { path: 'renter', select: 'name contact location' }
    ]);

    const pickupAddress = {
      name: booking.owner?.name || '',
      phone: booking.owner?.contact?.phone || '',
      address: booking.pickupAddress?.address || booking.item?.location?.address || '',
      pincode: booking.pickupAddress?.pincode || '',
      city: booking.pickupAddress?.city || booking.item?.location?.city || '',
      state: booking.pickupAddress?.state || booking.item?.location?.state || ''
    };
    const deliveryAddress = {
      name: booking.deliveryAddress?.name || booking.renter?.name || '',
      phone: booking.deliveryAddress?.phone || booking.renter?.contact?.phone || '',
      address: booking.deliveryAddress?.address || '',
      pincode: booking.deliveryAddress?.pincode || '',
      city: booking.deliveryAddress?.city || '',
      state: booking.deliveryAddress?.state || ''
    };

    const shipment = await createDelhiveryShipment({
      bookingId: booking._id.toString(),
      quantity: booking.quantity,
      fee: booking.deliveryFee,
      paymentMode: 'Prepaid',
      renterName: deliveryAddress.name,
      renterPhone: deliveryAddress.phone,
      ownerPhone: pickupAddress.phone,
      pickupAddress,
      deliveryAddress
    });
    booking.pickupAddress = pickupAddress;
    booking.deliveryAddress = deliveryAddress;
    booking.shipment = shipment;
  }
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
        providerRef: provider === 'razorpay' ? razorpayPaymentId : providerRef,
        currency: 'INR',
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
