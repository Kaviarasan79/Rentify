import { Item } from '../models/Item.js';
import { Booking } from '../models/Booking.js';
import { Favorite } from '../models/Favorite.js';
import { Notification } from '../models/Notification.js';
import { Message } from '../models/Message.js';
import { Review } from '../models/Review.js';
import { Transaction } from '../models/Transaction.js';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sanitizeItem } from '../utils/format.js';
import { roundRating } from '../utils/ratings.js';

async function buildRentalSummary(userId) {
  const [items, renterBookings, ownerBookings, favorites, notifications, messages] = await Promise.all([
    Item.find({ owner: userId }).populate('owner', 'name avatar location ratingAverage ratingCount').sort({ createdAt: -1 }).lean(),
    Booking.find({ renter: userId }).populate('item', 'title category images pricePerDay location ratingAverage ratingCount').populate('owner', 'name avatar location ratingAverage ratingCount').sort({ createdAt: -1 }).lean(),
    Booking.find({ owner: userId }).populate('item', 'title category images pricePerDay location ratingAverage ratingCount').populate('renter', 'name avatar location ratingAverage ratingCount').sort({ createdAt: -1 }).lean(),
    Favorite.find({ user: userId }).populate({ path: 'item', populate: { path: 'owner', select: 'name avatar location ratingAverage ratingCount' } }).sort({ createdAt: -1 }).lean(),
    Notification.find({ user: userId }).sort({ createdAt: -1 }).limit(10).lean(),
    Message.find({ $or: [{ sender: userId }, { recipient: userId }] }).sort({ createdAt: -1 }).limit(10).lean()
  ]);

  const stats = {
    activeListings: items.filter(item => item.status === 'approved').length,
    pendingListings: items.filter(item => item.status === 'pending').length,
    activeRentals: renterBookings.filter(booking => ['confirmed', 'active'].includes(booking.status)).length,
    completedRentals: renterBookings.filter(booking => booking.status === 'completed').length,
    favoritesCount: favorites.length,
    unreadNotifications: notifications.filter(notification => !notification.read).length,
    messagesCount: messages.length
  };

  return {
    items: items.map(item => sanitizeItem(item)),
    renterBookings,
    ownerBookings,
    favorites: favorites
      .map(favorite => {
        const item = sanitizeItem(favorite.item);
        return item ? { ...item, isFavorite: true } : null;
      })
      .filter(Boolean),
    notifications,
    stats
  };
}

async function buildRecommendations(userId) {
  const user = await User.findById(userId).lean();
  const favorites = await Favorite.find({ user: userId }).populate('item', 'category').lean();
  const favoriteCategories = new Set(favorites.map(favorite => favorite.item?.category).filter(Boolean));

  const recentBookings = await Booking.find({ renter: userId }).populate('item', 'category').lean();
  const bookedCategories = new Set(recentBookings.map(booking => booking.item?.category).filter(Boolean));

  const items = await Item.find({ status: 'approved', owner: { $ne: userId } })
    .populate('owner', 'name avatar location ratingAverage ratingCount')
    .sort({ isFeatured: -1, ratingAverage: -1, createdAt: -1 })
    .lean();

  return items
    .map(item => {
      let score = Number(item.ratingAverage || 0);
      if (item.isFeatured) score += 2;
      if (favoriteCategories.has(item.category)) score += 3;
      if (bookedCategories.has(item.category)) score += 1;
      if (user?.location?.city && item.location?.city && user.location.city === item.location.city) {
        score += 1;
      }
      return { item, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map(entry => sanitizeItem(entry.item));
}

export const getDashboard = asyncHandler(async (req, res) => {
  const [user, summary, recommendations, ratingReviews, transactions] = await Promise.all([
    User.findById(req.user._id).lean(),
    buildRentalSummary(req.user._id),
    buildRecommendations(req.user._id),
    Review.find({ reviewedUser: req.user._id, reviewType: 'owner' }).sort({ createdAt: -1 }).limit(10).lean(),
    Transaction.find({ $or: [{ payer: req.user._id }, { payee: req.user._id }] }).sort({ createdAt: -1 }).limit(10).lean()
  ]);

  const reviewAverage =
    ratingReviews.length > 0
      ? roundRating(ratingReviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / ratingReviews.length)
      : 0;

  res.json({
    profile: user,
    summary,
    recommendations,
    recentReviews: ratingReviews,
    reviewAverage,
    transactions
  });
});
