import { env } from '../config/env.js';
import { Booking } from '../models/Booking.js';
import { Item } from '../models/Item.js';
import { Message } from '../models/Message.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';
import { calculateBookingDays, isRangeOverlapping, parseDate } from '../utils/dates.js';
import { createNotification } from '../utils/notifications.js';
import { toNumber } from '../utils/format.js';

function bookingAccessFilter(user, booking) {
  return (
    String(booking.renter?._id || booking.renter) === String(user._id) ||
    String(booking.owner?._id || booking.owner) === String(user._id) ||
    user.role === 'admin'
  );
}

async function ensureItemBookable(item, startDate, endDate) {
  if (!item || item.status !== 'approved') {
    throw new AppError('Item is not available for booking', 400);
  }

  if (item.availability?.startDate && startDate < new Date(item.availability.startDate)) {
    throw new AppError('Selected dates are before the item becomes available', 400);
  }

  if (item.availability?.endDate && endDate > new Date(item.availability.endDate)) {
    throw new AppError('Selected dates are after the item availability window', 400);
  }

  const blocked = Array.isArray(item.blockedDates)
    ? item.blockedDates.some(range =>
        isRangeOverlapping(startDate, endDate, new Date(range.startDate), new Date(range.endDate))
      )
    : false;

  if (blocked) {
    throw new AppError('The item is blocked for one or more requested dates', 409);
  }

  const overlap = await Booking.findOne({
    item: item._id,
    status: { $in: ['pending', 'confirmed', 'active'] },
    startDate: { $lte: endDate },
    endDate: { $gte: startDate }
  });

  if (overlap) {
    throw new AppError('The item is already booked for the selected dates', 409);
  }
}

function serializeBooking(booking) {
  const doc = typeof booking.toObject === 'function' ? booking.toObject() : booking;
  return doc;
}

export const createBooking = asyncHandler(async (req, res) => {
  const { itemId, startDate, endDate, notes = '', pickupMethod = 'pickup', paymentProvider = 'mock' } = req.body;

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

  await ensureItemBookable(item, start, end);

  const days = calculateBookingDays(start, end);
  const subtotal = Number((days * item.pricePerDay).toFixed(2));
  const platformFee = Number(((subtotal * env.platformFeePercent) / 100).toFixed(2));
  const ownerPayout = Number((subtotal - platformFee).toFixed(2));

  const booking = await Booking.create({
    item: item._id,
    owner: item.owner,
    renter: req.user._id,
    startDate: start,
    endDate: end,
    days,
    subtotal,
    platformFee,
    ownerPayout,
    total: subtotal,
    notes,
    pickupMethod,
    paymentProvider,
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
