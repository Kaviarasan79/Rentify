import { User } from '../models/User.js';
import { Item } from '../models/Item.js';
import { Booking } from '../models/Booking.js';
import { Transaction } from '../models/Transaction.js';
import { Notification } from '../models/Notification.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';
import { publicUser } from '../utils/publicUser.js';
import { sanitizeItem } from '../utils/format.js';

export const getAdminStats = asyncHandler(async (_req, res) => {
  const [
    usersCount,
    itemsCount,
    pendingItems,
    approvedItems,
    bookingsCount,
    activeBookings,
    transactions,
    recentUsers,
    recentItems
  ] = await Promise.all([
    User.countDocuments(),
    Item.countDocuments(),
    Item.countDocuments({ status: 'pending' }),
    Item.countDocuments({ status: 'approved' }),
    Booking.countDocuments(),
    Booking.countDocuments({ status: { $in: ['confirmed', 'active'] } }),
    Transaction.find({ status: 'succeeded' }).sort({ createdAt: -1 }).lean(),
    User.find().sort({ createdAt: -1 }).limit(5).lean(),
    Item.find().populate('owner', 'name avatar').sort({ createdAt: -1 }).limit(5).lean()
  ]);

  const totalRevenue = transactions.reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0);
  const platformRevenue = transactions.reduce((sum, transaction) => sum + Number(transaction.platformFee || 0), 0);

  res.json({
    stats: {
      usersCount,
      itemsCount,
      pendingItems,
      approvedItems,
      bookingsCount,
      activeBookings,
      totalRevenue,
      platformRevenue
    },
    recentUsers: recentUsers.map(publicUser),
    recentItems: recentItems.map(item => sanitizeItem(item))
  });
});

export const listAdminUsers = asyncHandler(async (req, res) => {
  const { q = '', role, page = 1, limit = 20 } = req.query;
  const query = {};

  if (q) {
    query.$or = [
      { name: new RegExp(q, 'i') },
      { email: new RegExp(q, 'i') }
    ];
  }

  if (role) {
    query.role = role;
  }

  const currentPage = Math.max(1, Number(page));
  const pageSize = Math.min(50, Math.max(1, Number(limit)));

  const [users, total] = await Promise.all([
    User.find(query)
      .sort({ createdAt: -1 })
      .skip((currentPage - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    User.countDocuments(query)
  ]);

  res.json({
    users: users.map(publicUser),
    total,
    page: currentPage,
    limit: pageSize
  });
});

export const updateAdminUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new AppError('User not found', 404);
  }

  if (req.body.role) {
    user.role = req.body.role;
  }

  if (req.body.isActive !== undefined) {
    user.isActive = String(req.body.isActive).toLowerCase() === 'true';
  }

  await user.save();
  res.json({ user: publicUser(user) });
});

export const listAdminListings = asyncHandler(async (req, res) => {
  const { q = '', status, page = 1, limit = 20 } = req.query;
  const query = {};

  if (q) {
    query.$or = [
      { title: new RegExp(q, 'i') },
      { description: new RegExp(q, 'i') },
      { category: new RegExp(q, 'i') }
    ];
  }

  if (status) {
    query.status = status;
  }

  const currentPage = Math.max(1, Number(page));
  const pageSize = Math.min(50, Math.max(1, Number(limit)));

  const [items, total] = await Promise.all([
    Item.find(query)
      .populate('owner', 'name avatar location ratingAverage ratingCount')
      .sort({ createdAt: -1 })
      .skip((currentPage - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    Item.countDocuments(query)
  ]);

  res.json({
    items: items.map(item => sanitizeItem(item)),
    total,
    page: currentPage,
    limit: pageSize
  });
});

export const approveAdminListing = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id).populate('owner', 'name avatar location ratingAverage ratingCount');
  if (!item) {
    throw new AppError('Item not found', 404);
  }

  item.status = req.body.status === 'rejected' ? 'rejected' : 'approved';
  if (req.body.isFeatured !== undefined) {
    item.isFeatured = String(req.body.isFeatured).toLowerCase() === 'true';
  }
  await item.save();

  await Notification.create({
    user: item.owner._id,
    type: 'listing-status',
    title: item.status === 'approved' ? 'Listing approved' : 'Listing rejected',
    body: `${item.title} has been ${item.status}.`,
    link: `/items/${item._id}`,
    metadata: { itemId: item._id.toString() }
  });

  res.json({ item: sanitizeItem(item) });
});

export const listAdminTransactions = asyncHandler(async (req, res) => {
  const transactions = await Transaction.find({})
    .populate('booking', 'startDate endDate status total')
    .populate('payer', 'name email avatar')
    .populate('payee', 'name email avatar')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ transactions });
});
