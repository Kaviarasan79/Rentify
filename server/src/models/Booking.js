import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    renter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    days: { type: Number, required: true, min: 1 },
    subtotal: { type: Number, required: true, min: 0 },
    platformFee: { type: Number, required: true, min: 0 },
    ownerPayout: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'active', 'completed', 'cancelled', 'rejected'],
      default: 'pending'
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'pending', 'paid', 'refunded'],
      default: 'unpaid'
    },
    notes: { type: String, default: '' },
    pickupMethod: { type: String, enum: ['pickup', 'delivery'], default: 'pickup' },
    paymentProvider: { type: String, enum: ['stripe', 'mock'], default: 'mock' }
  },
  { timestamps: true }
);

bookingSchema.index({ item: 1, startDate: 1, endDate: 1 });
bookingSchema.index({ renter: 1, createdAt: -1 });
bookingSchema.index({ owner: 1, createdAt: -1 });

export const Booking = mongoose.model('Booking', bookingSchema);
