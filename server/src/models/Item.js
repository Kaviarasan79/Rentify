import mongoose from 'mongoose';

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    caption: { type: String, default: '' }
  },
  { _id: false }
);

const locationSchema = new mongoose.Schema(
  {
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    country: { type: String, default: 'India' },
    address: { type: String, default: '' },
    landmark: { type: String, default: '' }
  },
  { _id: false }
);

const availabilitySchema = new mongoose.Schema(
  {
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    startTime: { type: String, default: '' },
    endTime: { type: String, default: '' }
  },
  { _id: false }
);

const blockedDateSchema = new mongoose.Schema(
  {
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true }
  },
  { _id: false }
);

const itemSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    pricePerDay: { type: Number, required: true, min: 0 },
    deposit: { type: Number, default: 0, min: 0 },
    quantity: { type: Number, default: 1, min: 1 },
    condition: { type: String, default: 'Good' },
    status: {
      type: String,
      enum: ['draft', 'pending', 'approved', 'rejected', 'archived'],
      default: 'pending'
    },
    images: { type: [imageSchema], default: [] },
    location: { type: locationSchema, default: () => ({}) },
    availability: { type: availabilitySchema, default: () => ({}) },
    blockedDates: { type: [blockedDateSchema], default: [] },
    tags: { type: [String], default: [] },
    ratingAverage: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    viewCount: { type: Number, default: 0 },
    isFeatured: { type: Boolean, default: false },
    autoApprove: { type: Boolean, default: false }
  },
  { timestamps: true }
);

itemSchema.index({ title: 'text', description: 'text', tags: 'text' });
itemSchema.index({ category: 1, pricePerDay: 1, 'location.city': 1, status: 1 });

export const Item = mongoose.model('Item', itemSchema);
