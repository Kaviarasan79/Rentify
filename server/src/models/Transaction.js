import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
    payer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    payee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true, min: 0 },
    platformFee: { type: Number, required: true, min: 0 },
    ownerPayout: { type: Number, required: true, min: 0 },
    provider: { type: String, enum: ['razorpay', 'mock'], default: 'mock' },
    status: {
      type: String,
      enum: ['initiated', 'succeeded', 'failed', 'refunded'],
      default: 'initiated'
    },
    providerRef: { type: String, default: '' },
    currency: { type: String, default: 'INR' }
  },
  { timestamps: true }
);

transactionSchema.index({ booking: 1 }, { unique: true });

export const Transaction = mongoose.model('Transaction', transactionSchema);
