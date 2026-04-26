import { Booking } from '../models/Booking.js';
import { Item } from '../models/Item.js';
import { Review } from '../models/Review.js';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';
import { roundRating } from '../utils/ratings.js';

async function recalculateItemRating(itemId) {
  const reviews = await Review.find({ item: itemId, reviewType: 'item' }).lean();
  const count = reviews.length;
  const average =
    count > 0 ? reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / count : 0;

  await Item.findByIdAndUpdate(itemId, {
    $set: {
      ratingAverage: roundRating(average),
      ratingCount: count
    }
  });
}

async function recalculateUserRating(userId) {
  const reviews = await Review.find({ reviewedUser: userId, reviewType: 'owner' }).lean();
  const count = reviews.length;
  const average =
    count > 0 ? reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / count : 0;

  await User.findByIdAndUpdate(userId, {
    $set: {
      ratingAverage: roundRating(average),
      ratingCount: count
    }
  });
}

async function upsertReview(reviewPayload) {
  return Review.findOneAndUpdate(
    {
      booking: reviewPayload.booking,
      reviewer: reviewPayload.reviewer,
      reviewType: reviewPayload.reviewType
    },
    { $set: reviewPayload, $setOnInsert: reviewPayload },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

export const createReviews = asyncHandler(async (req, res) => {
  const { bookingId, itemRating, ownerRating, comment = '', itemComment = '', ownerComment = '' } = req.body;

  const booking = await Booking.findById(bookingId).populate('item');
  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  const isParticipant =
    String(booking.renter) === String(req.user._id) ||
    String(booking.owner) === String(req.user._id) ||
    req.user.role === 'admin';

  if (!isParticipant) {
    throw new AppError('You do not have permission to review this booking', 403);
  }

  if (['cancelled', 'rejected'].includes(booking.status)) {
    throw new AppError('Cancelled bookings cannot be reviewed', 400);
  }

  const createdReviews = [];
  const reviewerIsRenter = String(booking.renter) === String(req.user._id);
  const targetUser = reviewerIsRenter ? booking.owner : booking.renter;

  if (itemRating) {
    createdReviews.push(
      await upsertReview({
        booking: booking._id,
        item: booking.item._id,
        reviewer: req.user._id,
        reviewedUser: booking.item.owner,
        reviewType: 'item',
        rating: itemRating,
        comment: itemComment || comment
      })
    );
    await recalculateItemRating(booking.item._id);
  }

  if (ownerRating) {
    createdReviews.push(
      await upsertReview({
        booking: booking._id,
        item: booking.item._id,
        reviewer: req.user._id,
        reviewedUser: targetUser,
        reviewType: 'owner',
        rating: ownerRating,
        comment: ownerComment || comment
      })
    );
    await recalculateUserRating(targetUser);
  }

  res.status(201).json({ reviews: createdReviews });
});

export const getItemReviews = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.itemId).lean();
  if (!item) {
    throw new AppError('Item not found', 404);
  }

  const reviews = await Review.find({ item: item._id, reviewType: 'item' })
    .populate('reviewer', 'name avatar')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ reviews });
});

export const getUserReviews = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.userId).lean();
  if (!user) {
    throw new AppError('User not found', 404);
  }

  const reviews = await Review.find({ reviewedUser: user._id, reviewType: 'owner' })
    .populate('reviewer', 'name avatar')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ reviews });
});
