import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { connectDatabase } from '../config/db.js';
import { User, Item, Booking, Favorite, Review, Notification, Transaction } from '../models/index.js';

async function main() {
  await connectDatabase();

  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) {
    console.log('Database already has data. Seed skipped.');
    await mongoose.disconnect();
    return;
  }

  const admin = await User.create({
    name: 'Rentify Admin',
    email: 'admin@rentify.app',
    passwordHash: 'Admin123!',
    role: 'admin',
    bio: 'Platform administrator',
    location: {
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      address: 'MG Road',
      landmark: 'Near MG Road Metro Station'
    },
    contact: {
      phone: '+91 98765 43210',
      whatsapp: '+91 98765 43210'
    }
  });

  const owner = await User.create({
    name: 'Aisha Sharma',
    email: 'maya@rentify.app',
    passwordHash: 'Rentify123!',
    bio: 'I keep my garage full of useful gear and like lending things instead of buying duplicates.',
    location: {
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      address: 'Bandra West',
      landmark: 'Near Bandra railway station'
    },
    contact: {
      phone: '+91 98765 43211',
      whatsapp: '+91 98765 43211'
    }
  });

  const renter = await User.create({
    name: 'Arjun Patel',
    email: 'jordan@rentify.app',
    passwordHash: 'Rentify123!',
    bio: 'Weekend DIY fan who prefers renting tools for one-off projects.',
    location: {
      city: 'Pune',
      state: 'Maharashtra',
      country: 'India',
      address: 'Koregaon Park',
      landmark: 'Near Koregaon Park Plaza'
    },
    contact: {
      phone: '+91 98765 43212',
      whatsapp: '+91 98765 43212'
    }
  });

  const items = await Item.insertMany([
    {
      owner: owner._id,
      title: 'Cordless Drill Kit',
      description: '18V drill with battery, charger, and drill bit set. Great for weekend home repairs.',
      category: 'Tools',
      pricePerDay: 18,
      deposit: 75,
      quantity: 2,
      quantity: 1,
      condition: 'Like New',
      status: 'approved',
      isFeatured: true,
      images: [
        { url: 'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?auto=format&fit=crop&w=1200&q=80', publicId: 'seed-drill', caption: 'Cordless drill kit' }
      ],
      location: {
        city: 'Mumbai',
        state: 'Maharashtra',
        country: 'India',
        address: 'Bandra West',
        landmark: 'Near Bandra railway station'
      },
      availability: {
        startDate: new Date(),
        endDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 90),
        startTime: '09:00',
        endTime: '18:00'
      },
      tags: ['DIY', 'home repair', 'tool']
    },
    {
      owner: owner._id,
      title: 'Portable Projector',
      description: 'Compact 1080p projector with HDMI and USB support. Perfect for movie nights and presentations.',
      category: 'Electronics',
      pricePerDay: 35,
      deposit: 120,
      quantity: 1,
      condition: 'Excellent',
      status: 'approved',
      isFeatured: true,
      images: [
        { url: 'https://images.unsplash.com/photo-1497215842964-222b430dc094?auto=format&fit=crop&w=1200&q=80', publicId: 'seed-projector', caption: 'Portable projector' }
      ],
      location: {
        city: 'Mumbai',
        state: 'Maharashtra',
        country: 'India',
        address: 'Lower Parel',
        landmark: 'Near Lower Parel metro station'
      },
      availability: {
        startDate: new Date(),
        endDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 120),
        startTime: '09:00',
        endTime: '18:00'
      },
      tags: ['movie night', 'presentation', 'tv']
    },
    {
      owner: owner._id,
      title: 'Stand Mixer',
      description: 'Powerful kitchen mixer for cakes, bread dough, and weekend baking projects.',
      category: 'Kitchen',
      pricePerDay: 22,
      deposit: 90,
      quantity: 1,
      condition: 'Good',
      status: 'approved',
      images: [
        { url: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=1200&q=80', publicId: 'seed-mixer', caption: 'Stand mixer' }
      ],
      location: {
        city: 'Mumbai',
        state: 'Maharashtra',
        country: 'India',
        address: 'Juhu',
        landmark: 'Near Juhu Beach'
      },
      availability: {
        startDate: new Date(),
        endDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 60),
        startTime: '09:00',
        endTime: '18:00'
      },
      tags: ['baking', 'kitchen', 'appliance']
    },
    {
      owner: owner._id,
      title: 'Foldable Work Table',
      description: 'Sturdy foldable table for events, projects, or temporary workspace setups.',
      category: 'Furniture',
      pricePerDay: 15,
      deposit: 60,
      quantity: 3,
      condition: 'Good',
      status: 'approved',
      images: [
        { url: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80', publicId: 'seed-table', caption: 'Work table' }
      ],
      location: {
        city: 'Pune',
        state: 'Maharashtra',
        country: 'India',
        address: 'Koregaon Park',
        landmark: 'Near Koregaon Park Plaza'
      },
      availability: {
        startDate: new Date(),
        endDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 45),
        startTime: '09:00',
        endTime: '18:00'
      },
      tags: ['office', 'event', 'table']
    }
  ]);

  const booking = await Booking.create({
    item: items[0]._id,
    owner: owner._id,
    renter: renter._id,
    startDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 3),
    endDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 5),
    days: 2,
    subtotal: 36,
    platformFee: Number(((36 * env.platformFeePercent) / 100).toFixed(2)),
    ownerPayout: Number((36 - (36 * env.platformFeePercent) / 100).toFixed(2)),
    total: 36,
    status: 'confirmed',
    paymentStatus: 'paid',
    paymentProvider: 'mock',
    notes: 'Need it for a small shelf installation.'
  });

  await Favorite.create([
    { user: renter._id, item: items[0]._id },
    { user: renter._id, item: items[1]._id }
  ]);

  await Review.create([
    {
      booking: booking._id,
      item: items[0]._id,
      reviewer: renter._id,
      reviewedUser: owner._id,
      reviewType: 'item',
      rating: 5,
      comment: 'Great item and super easy pickup.'
    },
    {
      booking: booking._id,
      item: items[0]._id,
      reviewer: renter._id,
      reviewedUser: owner._id,
      reviewType: 'owner',
      rating: 5,
      comment: 'Friendly and responsive owner.'
    }
  ]);

  await Notification.create([
    {
      user: owner._id,
      type: 'seed',
      title: 'Welcome to Rentify',
      body: 'Your demo account is ready with sample listings and bookings.',
      link: '/dashboard'
    },
    {
      user: renter._id,
      type: 'seed',
      title: 'Demo renter account ready',
      body: 'Use this profile to explore bookings, chat, and reviews.',
      link: '/dashboard'
    }
  ]);

  await Transaction.create({
    booking: booking._id,
    payer: renter._id,
    payee: owner._id,
    amount: 36,
    platformFee: Number(((36 * env.platformFeePercent) / 100).toFixed(2)),
    ownerPayout: Number((36 - (36 * env.platformFeePercent) / 100).toFixed(2)),
    provider: 'mock',
    status: 'succeeded',
    providerRef: 'seed-transaction'
  });

  console.log('Rentify seed data created.');
  console.log('Admin login: admin@rentify.app / Admin123!');
  console.log('Owner login: maya@rentify.app / Rentify123!');
  console.log('Renter login: jordan@rentify.app / Rentify123!');

  await mongoose.disconnect();
}

main().catch(async error => {
  console.error(error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
