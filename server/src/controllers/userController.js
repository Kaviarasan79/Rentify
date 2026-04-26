import { User } from '../models/User.js';
import { Favorite } from '../models/Favorite.js';
import { Item } from '../models/Item.js';
import { Review } from '../models/Review.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';
import { publicUser } from '../utils/publicUser.js';
import { sanitizeItem } from '../utils/format.js';
import { roundRating } from '../utils/ratings.js';

async function buildUserStats(userId) {
  const [items, ownerReviews] = await Promise.all([
    Item.countDocuments({ owner: userId, status: 'approved' }),
    Review.find({ reviewedUser: userId, reviewType: 'owner' }).lean()
  ]);

  const ratingCount = ownerReviews.length;
  const ratingAverage =
    ratingCount > 0
      ? roundRating(
          ownerReviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / ratingCount
        )
      : 0;

  return {
    listingCount: items,
    ratingCount,
    ratingAverage,
    reviewCount: ownerReviews.length
  };
}

export const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new AppError('User not found', 404);
  }

  const [stats, favoriteCount] = await Promise.all([
    buildUserStats(user._id),
    Favorite.countDocuments({ user: user._id })
  ]);

  res.json({
    user: publicUser(user),
    stats: {
      ...stats,
      favoriteCount
    }
  });
});

export const getMyFavorites = asyncHandler(async (req, res) => {
  const favorites = await Favorite.find({ user: req.user._id })
    .populate({
      path: 'item',
      populate: { path: 'owner', select: 'name avatar location ratingAverage ratingCount' }
    })
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    items: favorites
      .map(entry => {
        const item = sanitizeItem(entry.item);
        return item ? { ...item, isFavorite: true } : null;
      })
      .filter(Boolean)
  });
});
