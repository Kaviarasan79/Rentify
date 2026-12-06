import { env } from '../config/env.js';
import { Booking } from '../models/Booking.js';
import { Item } from '../models/Item.js';
import { Message } from '../models/Message.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';
import { calculateBookingDays, isRangeOverlapping, parseDate } from '../utils/dates.js';
import { createNotification } from '../utils/notifications.js';
import { toNumber } from '../utils/format.js';
import {
  calculateDeliveryFee,
  checkDeliveryServiceability,
  getDelhiveryTracking
} from '../services/deliveryService.js';

function bookingAccessFilter(user, booking) {
  return (
    String(booking.renter?._id || booking.renter) === String(user._id) ||
    String(booking.owner?._id || booking.owner) === String(user._id) ||
    user.role === 'admin'
  );
}

async function ensureItemBookable(item, startDate, endDate, quantity) {
  if (!item || item.status !== 'approved') {
    throw new AppError('Item is not available for booking', 400);
  }

  if (item.availability?.startDate && startDate < new Date(item.availability.startDate)) {
    throw new AppError('Selected dates are before the item becomes available', 400);
  }

  if (item.availability?.endDate && endDate > new Date(item.availability.endDate)) {
    throw new AppError('Selected dates are after the item availability window', 400);
  }

  const startTime = item.availability?.startTime;
  const endTime = item.availability?.endTime;
  if (startTime && endTime) {
    const [startHour, startMinute] = startTime.split(':').map(Number);
    const [endHour, endMinute] = endTime.split(':').map(Number);
    const bookingStartMinutes = startDate.getHours() * 60 + startDate.getMinutes();
    const bookingEndMinutes = endDate.getHours() * 60 + endDate.getMinutes();
    if (
      bookingStartMinutes < startHour * 60 + startMinute ||
      bookingEndMinutes > endHour * 60 + endMinute
    ) {
      throw new AppError(`Booking time must be between ${startTime} and ${endTime}`, 400);
    }
  }

  const blocked = Array.isArray(item.blockedDates)
    ? item.blockedDates.some(range =>
        isRangeOverlapping(startDate, endDate, new Date(range.startDate), new Date(range.endDate))
      )
    : false;

  if (blocked) {
    throw new AppError('The item is blocked for one or more requested dates', 409);
  }

  const overlaps = await Booking.find({
    item: item._id,
    status: { $in: ['pending', 'confirmed', 'active'] },
    startDate: { $lte: endDate },
    endDate: { $gte: startDate }
  }).select('quantity');

  const bookedQuantity = overlaps.reduce((sum, booking) => sum + Number(booking.quantity || 1), 0);
  const availableQuantity = Math.max(0, Number(item.quantity || 1) - bookedQuantity);
  if (quantity > availableQuantity) {
    throw new AppError(
      availableQuantity === 0
        ? 'The item is fully booked for the selected dates'
        : `Only ${availableQuantity} item(s) available for the selected dates`,
      409
    );
  }
}

function applyPromoCode(code, subtotal) {
  const promoRates = {
    RENT10: 0.10,
    SAVE15: 0.15,
    WELCOME20: 0.20
  };
  const normalizedCode = String(code || '').trim().toUpperCase();
  const rate = promoRates[normalizedCode] || 0;
  const discountAmount = rate ? Number((subtotal * rate).toFixed(2)) : 0;
  return {
    promoCode: rate ? normalizedCode : '',
    discountAmount,
    discountedSubtotal: Number((subtotal - discountAmount).toFixed(2))
  };
}

function serializeBooking(booking) {
  const doc = typeof booking.toObject === 'function' ? booking.toObject() : booking;
  return doc;
}

export const getDeliveryQuote = asyncHandler(async (req, res) => {
  const { pickupPincode, deliveryPincode, quantity = 1, weightKg = 1 } = req.query;
  const serviceability = await checkDeliveryServiceability(pickupPincode, deliveryPincode);
  if (!serviceability.serviceable) {
    return res.json({
      ...serviceability,
      fee: 0,
      estimatedDays: null
    });
  }

  res.json({
    ...serviceability,
    fee: calculateDeliveryFee(quantity, weightKg),
    estimatedDays: env.delhiveryToken ? '2-5 business days' : '1-3 demo business days'
  });
});

export const getDeliveryTracking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking || !bookingAccessFilter(req.user, booking)) {
    throw new AppError('Booking not found', 404);
  }
  if (!booking.shipment?.awb) {
    throw new AppError('Shipment has not been created yet', 400);
  }

  const tracking = await getDelhiveryTracking(booking.shipment.awb);
  if (tracking.status) {
    booking.shipment.status = tracking.status;
    await booking.save();
  }
  res.json({ tracking });
});

export const createBooking = asyncHandler(async (req, res) => {
  const {
    itemId,
    startDate,
    endDate,
    quantity = 1,
    promoCode = '',
    notes = '',
    pickupMethod = 'pickup',
    paymentProvider = 'mock',
    pickupAddress = {},
    deliveryAddress = {}
  } = req.body;

  if (!itemId || !startDate || !endDate) {
    throw new AppError('Item, start date, and end date are required', 400);
  }

  const item = await Item.findById(itemId);
  if (!item) {
    throw new AppError('Item not found', 404);
  }

  const start = parseDate(startDate);
  const end = parseDate(endDate);
  if (!start || !end || end < start) {
    throw new AppError('Please provide a valid booking date range', 400);
  }

  const requestedQuantity = Math.max(1, toNumber(quantity, 1));
  await ensureItemBookable(item, start, end, requestedQuantity);

  const days = calculateBookingDays(start, end);
  const subtotal = Number((days * item.pricePerDay * requestedQuantity).toFixed(2));
  const promo = applyPromoCode(promoCode, subtotal);
  const platformFee = Number(((promo.discountedSubtotal * env.platformFeePercent) / 100).toFixed(2));
  const ownerPayout = Number((promo.discountedSubtotal - platformFee).toFixed(2));
  let deliveryFee = 0;

  if (pickupMethod === 'delivery') {
    if (!pickupAddress.pincode || !deliveryAddress.pincode) {
      throw new AppError('Pickup and delivery PIN codes are required', 400);
    }
    await checkDeliveryServiceability(pickupAddress.pincode, deliveryAddress.pincode);
    deliveryFee = calculateDeliveryFee(requestedQuantity);
  }

  const booking = await Booking.create({
    item: item._id,
    owner: item.owner,
    renter: req.user._id,
    startDate: start,
    endDate: end,
    days,
    quantity: requestedQuantity,
    subtotal,
    discountAmount: promo.discountAmount,
    promoCode: promo.promoCode,
    deliveryFee,
    platformFee,
    ownerPayout,
    total: Number((promo.discountedSubtotal + deliveryFee).toFixed(2)),
    notes,
    pickupMethod,
    paymentProvider,
    pickupAddress,
    deliveryAddress,
    status: 'pending',
    paymentStatus: 'pending'
  });

  const populated = await booking.populate([
    { path: 'item', select: 'title category images pricePerDay location ratingAverage ratingCount' },
    { path: 'owner', select: 'name avatar location ratingAverage ratingCount' },
    { path: 'renter', select: 'name avatar location ratingAverage ratingCount' }
  ]);

  await createNotification({
    user: item.owner,
    type: 'booking-request',
    title: 'New booking request',
    body: `${req.user.name} wants to rent ${item.title}.`,
    link: `/dashboard/bookings/${booking._id}`,
    metadata: { bookingId: booking._id.toString(), itemId: item._id.toString() }
  });

  res.status(201).json({ booking: serializeBooking(populated) });
});

export const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ renter: req.user._id })
    .populate('item', 'title category images pricePerDay location ratingAverage ratingCount')
    .populate('owner', 'name avatar location ratingAverage ratingCount')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ bookings });
});

export const getOwnerBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ owner: req.user._id })
    .populate('item', 'title category images pricePerDay location ratingAverage ratingCount')
    .populate('renter', 'name avatar location ratingAverage ratingCount')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ bookings });
});

export const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate('item', 'title category images pricePerDay location ratingAverage ratingCount owner')
    .populate('owner', 'name avatar location ratingAverage ratingCount contact')
    .populate('renter', 'name avatar location ratingAverage ratingCount contact')
    .lean();

  if (!booking || !bookingAccessFilter(req.user, booking)) {
    throw new AppError('Booking not found', 404);
  }

  res.json({ booking });
});

export const updateBookingStatus = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  const isParticipant =
    String(booking.owner) === String(req.user._id) ||
    String(booking.renter) === String(req.user._id) ||
    req.user.role === 'admin';

  if (!isParticipant) {
    throw new AppError('You do not have permission to update this booking', 403);
  }

  const nextStatus = req.body.status;
  const allowed = ['confirmed', 'active', 'completed', 'cancelled', 'rejected'];

  if (!allowed.includes(nextStatus)) {
    throw new AppError('Unsupported booking status', 400);
  }

  booking.status = nextStatus;

  if (nextStatus === 'confirmed' && booking.paymentStatus === 'unpaid') {
    booking.paymentStatus = 'pending';
  }

  if (nextStatus === 'cancelled' && booking.paymentStatus === 'paid') {
    booking.paymentStatus = 'refunded';
  }

  await booking.save();

  await createNotification({
    user: String(booking.owner) === String(req.user._id) ? booking.renter : booking.owner,
    type: 'booking-update',
    title: 'Booking status updated',
    body: `Booking ${booking._id.toString()} is now ${booking.status}.`,
    link: `/bookings/${booking._id}`,
    metadata: { bookingId: booking._id.toString() }
  });

  res.json({ booking: serializeBooking(booking) });
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  const isParticipant =
    String(booking.owner) === String(req.user._id) ||
    String(booking.renter) === String(req.user._id) ||
    req.user.role === 'admin';

  if (!isParticipant) {
    throw new AppError('You do not have permission to cancel this booking', 403);
  }

  if (['completed', 'rejected'].includes(booking.status)) {
    throw new AppError('This booking can no longer be cancelled', 400);
  }

  booking.status = 'cancelled';
  if (booking.paymentStatus === 'paid') {
    booking.paymentStatus = 'refunded';
  }
  await booking.save();

  res.json({ booking: serializeBooking(booking) });
});

export const getBookingMessages = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).lean();
  if (!booking || !bookingAccessFilter(req.user, booking)) {
    throw new AppError('Booking not found', 404);
  }

  const messages = await Message.find({ booking: booking._id })
    .populate('sender', 'name avatar')
    .populate('recipient', 'name avatar')
    .sort({ createdAt: 1 })
    .lean();

  res.json({ messages });
});
