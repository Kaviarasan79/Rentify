import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    body: { type: String, required: true, trim: true },
    attachments: { type: [String], default: [] },
    readAt: { type: Date, default: null }
  },
  { timestamps: true }
);

messageSchema.index({ booking: 1, createdAt: -1 });

export const Message = mongoose.model('Message', messageSchema);
