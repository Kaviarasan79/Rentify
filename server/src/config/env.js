import dotenv from 'dotenv';

dotenv.config();

const toNumber = value => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const env = {
  port: toNumber(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rentify',
  jwtSecret: process.env.JWT_SECRET || 'rentify-secret',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
  delhiveryToken: process.env.DELHIVERY_TOKEN || '',
  delhiveryApiBaseUrl: process.env.DELHIVERY_API_BASE_URL || 'https://track.delhivery.com',
  delhiveryWarehouseName: process.env.DELHIVERY_WAREHOUSE_NAME || 'Rentify',
  platformFeePercent: toNumber(process.env.PLATFORM_FEE_PERCENT) || 8,
  autoApproveListings: String(process.env.AUTO_APPROVE_LISTINGS || '').toLowerCase() === 'true'
};
