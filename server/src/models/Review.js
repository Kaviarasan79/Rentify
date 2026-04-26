import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reviewedUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reviewType: { type: String, enum: ['item', 'owner'], required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '' }
  },
  { timestamps: true }
);

reviewSchema.index({ booking: 1, reviewer: 1, reviewType: 1 }, { unique: true });
reviewSchema.index({ item: 1, reviewType: 1 });

export const Review = mongoose.model('Review', reviewSchema);
