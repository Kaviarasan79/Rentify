import mongoose from 'mongoose';

const addressSchema = new mongoose.Schema(
  {
    name: { type: String, default: '' },
    phone: { type: String, default: '' },
    address: { type: String, default: '' },
    pincode: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' }
  },
  { _id: false }
);

const shipmentSchema = new mongoose.Schema(
  {
    provider: { type: String, enum: ['mock', 'delhivery'], default: 'mock' },
    awb: { type: String, default: '' },
    status: { type: String, default: '' },
    riderName: { type: String, default: '' },
    riderPhone: { type: String, default: '' },
    trackingUrl: { type: String, default: '' },
    fee: { type: Number, default: 0 },
    paymentMode: { type: String, enum: ['Prepaid', 'COD'], default: 'Prepaid' }
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    renter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    days: { type: Number, required: true, min: 1 },
    quantity: { type: Number, required: true, min: 1 },
    subtotal: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    promoCode: { type: String, default: '' },
    deliveryFee: { type: Number, default: 0, min: 0 },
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
    paymentProvider: { type: String, enum: ['razorpay', 'mock'], default: 'mock' },
    pickupAddress: { type: addressSchema, default: () => ({}) },
    deliveryAddress: { type: addressSchema, default: () => ({}) },
    shipment: { type: shipmentSchema, default: () => ({}) }
  },
  { timestamps: true }
);

bookingSchema.index({ item: 1, startDate: 1, endDate: 1 });
bookingSchema.index({ renter: 1, createdAt: -1 });
bookingSchema.index({ owner: 1, createdAt: -1 });

export const Booking = mongoose.model('Booking', bookingSchema);
