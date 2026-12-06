import { User } from '../models/User.js';
import { Booking } from '../models/Booking.js';
import { Favorite } from '../models/Favorite.js';
import { generateToken } from '../utils/token.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';
import { publicUser } from '../utils/publicUser.js';
import { applyProfileUpdates, normalizeIndianPhone, normalizeLocation } from '../utils/format.js';

function buildSessionResponse(user) {
  const token = generateToken(user);
  return {
    token,
    user: publicUser(user)
  };
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, location, contact } = req.body;

  if (!name || !email || !password) {
    throw new AppError('Name, email, and password are required', 400);
  }

  const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
  if (existingUser) {
    throw new AppError('An account with that email already exists', 409);
  }

  const user = await User.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    passwordHash: password,
    location: normalizeLocation(location),
    contact: {
      phone: normalizeIndianPhone(contact?.phone),
      whatsapp: normalizeIndianPhone(contact?.whatsapp || contact?.phone)
    }
  });

  res.status(201).json(buildSessionResponse(user));
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError('Email and password are required', 400);
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const passwordMatches = await user.comparePassword(password);
  if (!passwordMatches) {
    throw new AppError('Invalid email or password', 401);
  }

  res.json(buildSessionResponse(user));
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  const [favoriteCount, bookingCount] = await Promise.all([
    Favorite.countDocuments({ user: req.user._id }),
    Booking.countDocuments({
      $or: [{ renter: req.user._id }, { owner: req.user._id }]
    })
  ]);

  res.json({
    user: {
      ...req.user,
      favoriteCount,
      bookingCount
    }
  });
});

export const updateMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+passwordHash');

  if (!user) {
    throw new AppError('User not found', 404);
  }

  const { currentPassword, newPassword } = req.body;

  applyProfileUpdates(user, {
    ...req.body,
    location: req.body.location ? normalizeLocation(req.body.location) : undefined
  });

  if (newPassword) {
    if (!currentPassword) {
      throw new AppError('Current password is required to update password', 400);
    }

    const passwordMatches = await user.comparePassword(currentPassword);
    if (!passwordMatches) {
      throw new AppError('Current password is incorrect', 400);
    }

    user.passwordHash = newPassword;
  }

  await user.save();
  res.json({ user: publicUser(user) });
});
