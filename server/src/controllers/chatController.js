import { Booking } from '../models/Booking.js';
import { Message } from '../models/Message.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';
import { createNotification } from '../utils/notifications.js';

function isBookingParticipant(booking, userId) {
  return (
    String(booking.renter?._id || booking.renter) === String(userId) ||
    String(booking.owner?._id || booking.owner) === String(userId)
  );
}

export const getThreads = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({
    $or: [{ renter: req.user._id }, { owner: req.user._id }]
  })
    .populate('item', 'title category images')
    .populate('owner', 'name avatar')
    .populate('renter', 'name avatar')
    .sort({ updatedAt: -1 })
    .lean();

  const threads = await Promise.all(
    bookings.map(async booking => {
      const lastMessage = await Message.findOne({ booking: booking._id })
        .populate('sender', 'name avatar')
        .sort({ createdAt: -1 })
        .lean();

      const unreadCount = await Message.countDocuments({
        booking: booking._id,
        recipient: req.user._id,
        readAt: null
      });

      return {
        booking,
        lastMessage,
        unreadCount
      };
    })
  );

  res.json({ threads });
});

export const getThreadMessages = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.bookingId).lean();
  if (!booking || !isBookingParticipant(booking, req.user._id) && req.user.role !== 'admin') {
    throw new AppError('Chat thread not found', 404);
  }

  await Message.updateMany(
    { booking: booking._id, recipient: req.user._id, readAt: null },
    { readAt: new Date() }
  );

  const messages = await Message.find({ booking: booking._id })
    .populate('sender', 'name avatar')
    .populate('recipient', 'name avatar')
    .sort({ createdAt: 1 })
    .lean();

  res.json({ messages });
});

export const sendThreadMessage = asyncHandler(async (req, res) => {
  const { body } = req.body;

  if (!body || !body.trim()) {
    throw new AppError('Message body is required', 400);
  }

  const booking = await Booking.findById(req.params.bookingId);
  if (!booking || !isBookingParticipant(booking, req.user._id) && req.user.role !== 'admin') {
    throw new AppError('Chat thread not found', 404);
  }

  const recipient = String(booking.renter) === String(req.user._id) ? booking.owner : booking.renter;
  const message = await Message.create({
    booking: booking._id,
    item: booking.item,
    sender: req.user._id,
    recipient,
    body: body.trim(),
    attachments: Array.isArray(req.body.attachments) ? req.body.attachments : []
  });

  const populated = await message.populate([
    { path: 'sender', select: 'name avatar' },
    { path: 'recipient', select: 'name avatar' }
  ]);

  const io = req.app.get('io');
  if (io) {
    io.to(`booking:${booking._id.toString()}`).emit('chat:new-message', populated);
    io.to(`user:${recipient.toString()}`).emit('chat:new-message', populated);
  }

  await createNotification({
    user: recipient,
    type: 'message',
    title: 'New message',
    body: `${req.user.name} sent you a message.`,
    link: `/bookings/${booking._id}`,
    metadata: { bookingId: booking._id.toString(), messageId: message._id.toString() }
  });

  res.status(201).json({ message: populated });
});
