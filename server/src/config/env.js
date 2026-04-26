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
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
  platformFeePercent: toNumber(process.env.PLATFORM_FEE_PERCENT) || 8,
  autoApproveListings: String(process.env.AUTO_APPROVE_LISTINGS || '').toLowerCase() === 'true'
};
