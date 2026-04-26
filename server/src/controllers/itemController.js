import { env } from '../config/env.js';
import { Item } from '../models/Item.js';
import { Booking } from '../models/Booking.js';
import { Favorite } from '../models/Favorite.js';
import { Review } from '../models/Review.js';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';
import { distanceKm } from '../utils/geo.js';
import {
  normalizeImages,
  normalizeLocation,
  normalizeTags,
  parseJsonField,
  sanitizeItem,
  toNumber
} from '../utils/format.js';
import { isRangeOverlapping, parseDate, calculateBookingDays } from '../utils/dates.js';
import { createNotification } from '../utils/notifications.js';

function itemFilterDistance(item, lat, lng, radius) {
  if (item?.location?.lat == null || item?.location?.lng == null) {
    return false;
  }

  return distanceKm(lat, lng, item.location.lat, item.location.lng) <= radius;
}

function isItemAvailable(item, startDate, endDate) {
  if (item.availability?.startDate && startDate < item.availability.startDate) {
    return false;
  }

  if (item.availability?.endDate && endDate > item.availability.endDate) {
    return false;
  }

  if (
    Array.isArray(item.blockedDates) &&
    item.blockedDates.some(range =>
      isRangeOverlapping(startDate, endDate, new Date(range.startDate), new Date(range.endDate))
    )
  ) {
    return false;
  }

  return true;
}

function serializeItemWithFavorite(item, favoriteItemIds = []) {
  const serialized = sanitizeItem(item);
  if (!serialized) {
    return null;
  }

  serialized.isFavorite = favoriteItemIds.some(id => String(id) === String(serialized._id));
  return serialized;
}

async function getFavoriteItemIds(userId) {
  const favorites = await Favorite.find({ user: userId }).select('item').lean();
  return favorites.map(favorite => favorite.item);
}

export const listItems = asyncHandler(async (req, res) => {
  const {
    q,
    category,
    city,
    state,
    minPrice,
    maxPrice,
    lat,
    lng,
    radius = 30,
    page = 1,
    limit = 12,
    featured
  } = req.query;

  const query = {
    status: 'approved'
  };

  if (category) {
    query.category = category;
  }

  if (city) {
    query['location.city'] = new RegExp(city, 'i');
  }

  if (state) {
    query['location.state'] = new RegExp(state, 'i');
  }

  if (featured === 'true') {
    query.isFeatured = true;
  }

  if (q) {
    query.$or = [
      { title: new RegExp(q, 'i') },
      { description: new RegExp(q, 'i') },
      { tags: new RegExp(q, 'i') }
    ];
  }

  const items = await Item.find(query)
    .populate('owner', 'name avatar location ratingAverage ratingCount')
    .sort({ isFeatured: -1, createdAt: -1 })
    .lean();

  let filtered = items;

  if (minPrice || maxPrice) {
    const min = minPrice ? toNumber(minPrice, 0) : 0;
    const max = maxPrice ? toNumber(maxPrice, Number.MAX_SAFE_INTEGER) : Number.MAX_SAFE_INTEGER;
    filtered = filtered.filter(item => item.pricePerDay >= min && item.pricePerDay <= max);
  }

  if (lat != null && lng != null) {
    const latNum = toNumber(lat, null);
    const lngNum = toNumber(lng, null);
    const radiusNum = toNumber(radius, 30);
    filtered = filtered.filter(item => itemFilterDistance(item, latNum, lngNum, radiusNum));
  }

  if (req.query.availabilityStart && req.query.availabilityEnd) {
    const startDate = parseDate(req.query.availabilityStart);
    const endDate = parseDate(req.query.availabilityEnd);
    if (startDate && endDate) {
      filtered = filtered.filter(item => isItemAvailable(item, startDate, endDate));
    }
  }

  const currentPage = Math.max(1, toNumber(page, 1));
  const pageSize = Math.min(50, Math.max(1, toNumber(limit, 12)));
  const startIndex = (currentPage - 1) * pageSize;
  const favoriteItemIds = req.user ? await getFavoriteItemIds(req.user._id) : [];
  const pagedItems = filtered.slice(startIndex, startIndex + pageSize);

  res.json({
    items: pagedItems.map(item => serializeItemWithFavorite(item, favoriteItemIds)),
    page: currentPage,
    limit: pageSize,
    total: filtered.length
  });
});

export const getFeaturedItems = asyncHandler(async (req, res) => {
  const favoriteItemIds = req.user ? await getFavoriteItemIds(req.user._id) : [];
  const items = await Item.find({ status: 'approved', isFeatured: true })
    .populate('owner', 'name avatar location ratingAverage ratingCount')
    .sort({ ratingAverage: -1, createdAt: -1 })
    .limit(8)
    .lean();

  res.json({
    items: items.map(item => serializeItemWithFavorite(item, favoriteItemIds))
  });
});

export const getRecommendedItems = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).lean();
  const favorites = await Favorite.find({ user: req.user._id })
    .populate({
      path: 'item',
      select: 'category location owner',
      populate: { path: 'owner', select: 'location' }
    })
    .lean();

  const favoriteCategories = new Set(favorites.map(favorite => favorite.item?.category).filter(Boolean));
  const favoriteOwners = new Set(
    favorites
      .map(favorite => favorite.item?.owner?._id || favorite.item?.owner)
      .filter(Boolean)
      .map(owner => String(owner))
  );

  const bookings = await Booking.find({ renter: req.user._id })
    .populate('item', 'category location')
    .lean();

  const bookedCategories = new Set(bookings.map(booking => booking.item?.category).filter(Boolean));
  const nearbyCoords = user?.location?.lat != null && user?.location?.lng != null
    ? { lat: user.location.lat, lng: user.location.lng }
    : null;

  const candidates = await Item.find({
    status: 'approved',
    owner: { $ne: req.user._id }
  })
    .populate('owner', 'name avatar location ratingAverage ratingCount')
    .lean();

  const scored = candidates
    .map(item => {
      let score = 0;
      if (favoriteCategories.has(item.category)) score += 4;
      if (bookedCategories.has(item.category)) score += 2;
      if (item.isFeatured) score += 3;
      score += Number(item.ratingAverage || 0);
      score += Math.min(Number(item.ratingCount || 0) / 5, 2);

      if (
        nearbyCoords &&
        item.location?.lat != null &&
        item.location?.lng != null &&
        distanceKm(nearbyCoords.lat, nearbyCoords.lng, item.location.lat, item.location.lng) < 40
      ) {
        score += 2;
      }

      if (favoriteOwners.has(String(item.owner?._id || item.owner))) {
        score += 1;
      }

      return { item, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map(entry => serializeItemWithFavorite(entry.item, favorites.map(favorite => favorite.item?._id || favorite.item)));

  res.json({ items: scored });
});

export const getItemById = asyncHandler(async (req, res) => {
  const item = await Item.findByIdAndUpdate(
    req.params.id,
    { $inc: { viewCount: 1 } },
    { new: true }
  )
    .populate('owner', 'name avatar bio location contact ratingAverage ratingCount')
    .lean();

  if (!item || item.status === 'archived' || item.status === 'rejected') {
    throw new AppError('Item not found', 404);
  }

  const favorite = req.user
    ? await Favorite.findOne({ user: req.user._id, item: item._id }).lean()
    : null;

  res.json({
    item: {
      ...sanitizeItem(item),
      isFavorite: Boolean(favorite)
    }
  });
});

export const getItemBookings = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id).lean();
  if (!item) {
    throw new AppError('Item not found', 404);
  }

  const bookings = await Booking.find({
    item: item._id,
    status: { $in: ['confirmed', 'active', 'completed'] }
  })
    .select('startDate endDate status')
    .sort({ startDate: 1 })
    .lean();

  res.json({
    itemId: item._id,
    blockedDates: bookings
  });
});

export const getItemReviews = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id).lean();
  if (!item) {
    throw new AppError('Item not found', 404);
  }

  const [itemReviews, ownerReviews] = await Promise.all([
    Review.find({ item: item._id, reviewType: 'item' })
      .populate('reviewer', 'name avatar')
      .sort({ createdAt: -1 })
      .lean(),
    Review.find({ reviewedUser: item.owner, reviewType: 'owner' })
      .populate('reviewer', 'name avatar')
      .sort({ createdAt: -1 })
      .lean()
  ]);

  res.json({
    itemReviews,
    ownerReviews
  });
});

export const createItem = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    category,
    pricePerDay,
    deposit = 0,
    condition = 'Good'
  } = req.body;

  if (!title || !description || !category || !pricePerDay) {
    throw new AppError('Title, description, category, and price are required', 400);
  }

  const images = normalizeImages(req.files || [], parseJsonField(req.body.existingImages, []));
  const location = req.body.location
    ? normalizeLocation(parseJsonField(req.body.location, {}))
    : normalizeLocation(req.body);
  const availability = parseJsonField(req.body.availability, {});
  const blockedDates = parseJsonField(req.body.blockedDates, []);
  const tags = normalizeTags(req.body.tags);
  const status = env.autoApproveListings || req.user.role === 'admin' ? 'approved' : 'pending';

  const item = await Item.create({
    owner: req.user._id,
    title: title.trim(),
    description: description.trim(),
    category: category.trim(),
    pricePerDay: toNumber(pricePerDay, 0),
    deposit: toNumber(deposit, 0),
    condition: condition.trim(),
    images,
    location,
    availability: {
      startDate: availability.startDate ? new Date(availability.startDate) : null,
      endDate: availability.endDate ? new Date(availability.endDate) : null
    },
    blockedDates: Array.isArray(blockedDates)
      ? blockedDates
          .filter(Boolean)
          .map(range => ({
            startDate: new Date(range.startDate),
            endDate: new Date(range.endDate)
          }))
      : [],
    tags,
    status,
    isFeatured: req.user.role === 'admin' && String(req.body.isFeatured || '').toLowerCase() === 'true'
  });

  res.status(201).json({
    item: sanitizeItem(await item.populate('owner', 'name avatar location ratingAverage ratingCount'))
  });
});

export const updateItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) {
    throw new AppError('Item not found', 404);
  }

  const isOwner = String(item.owner) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAdmin) {
    throw new AppError('You do not have permission to update this item', 403);
  }

  const allowedFields = ['title', 'description', 'category', 'pricePerDay', 'deposit', 'condition'];
  allowedFields.forEach(field => {
    if (req.body[field] !== undefined) {
      item[field] = field === 'pricePerDay' || field === 'deposit' ? toNumber(req.body[field], item[field]) : req.body[field];
    }
  });

  if (req.body.location) {
    item.location = normalizeLocation(parseJsonField(req.body.location, {}));
  } else if (req.body.city || req.body.state || req.body.address) {
    item.location = normalizeLocation(req.body);
  }

  if (req.body.availability) {
    const availability = parseJsonField(req.body.availability, {});
    item.availability = {
      startDate: availability.startDate ? new Date(availability.startDate) : null,
      endDate: availability.endDate ? new Date(availability.endDate) : null
    };
  }

  if (req.body.blockedDates) {
    const blockedDates = parseJsonField(req.body.blockedDates, []);
    item.blockedDates = Array.isArray(blockedDates)
      ? blockedDates
          .filter(Boolean)
          .map(range => ({
            startDate: new Date(range.startDate),
            endDate: new Date(range.endDate)
          }))
      : [];
  }

  if (req.body.tags !== undefined) {
    item.tags = normalizeTags(req.body.tags);
  }

  if (req.files?.length || req.body.existingImages) {
    const existingImages = parseJsonField(req.body.existingImages, item.images);
    item.images = normalizeImages(req.files || [], existingImages || []);
  }

  if (isAdmin && req.body.status) {
    item.status = req.body.status;
  }

  if (req.body.isFeatured !== undefined && isAdmin) {
    item.isFeatured = String(req.body.isFeatured).toLowerCase() === 'true';
  }

  await item.save();
  const populated = await item.populate('owner', 'name avatar location ratingAverage ratingCount');
  res.json({ item: sanitizeItem(populated) });
});

export const deleteItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) {
    throw new AppError('Item not found', 404);
  }

  const isOwner = String(item.owner) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAdmin) {
    throw new AppError('You do not have permission to delete this item', 403);
  }

  item.status = 'archived';
  await item.save();
  res.json({ success: true });
});

export const approveItem = asyncHandler(async (req, res) => {
  if (req.user.role !== 'admin') {
    throw new AppError('Admin access required', 403);
  }

  const item = await Item.findById(req.params.id).populate('owner', 'name avatar location ratingAverage ratingCount');
  if (!item) {
    throw new AppError('Item not found', 404);
  }

  item.status = req.body.status === 'rejected' ? 'rejected' : 'approved';
  if ('isFeatured' in req.body) {
    item.isFeatured = String(req.body.isFeatured).toLowerCase() === 'true';
  }
  await item.save();

  await createNotification({
    user: item.owner._id,
    type: 'listing-status',
    title: item.status === 'approved' ? 'Listing approved' : 'Listing rejected',
    body: `${item.title} has been ${item.status}.`,
    link: `/items/${item._id}`,
    metadata: { itemId: item._id.toString() }
  });

  res.json({ item: sanitizeItem(item) });
});

export const toggleFavorite = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id).lean();
  if (!item || item.status !== 'approved') {
    throw new AppError('Item not found', 404);
  }

  const existing = await Favorite.findOne({ user: req.user._id, item: item._id });
  let favorited = false;

  if (existing) {
    await existing.deleteOne();
  } else {
    await Favorite.create({ user: req.user._id, item: item._id });
    favorited = true;
  }

  res.json({ favorited });
});

export const removeFavorite = asyncHandler(async (req, res) => {
  await Favorite.deleteOne({ user: req.user._id, item: req.params.id });
  res.json({ favorited: false });
});

export const listNearbyItems = asyncHandler(async (req, res) => {
  const { lat, lng, radius = 30 } = req.query;
  if (lat == null || lng == null) {
    throw new AppError('Latitude and longitude are required', 400);
  }

  const latNum = toNumber(lat, null);
  const lngNum = toNumber(lng, null);
  const radiusNum = toNumber(radius, 30);

  const items = await Item.find({ status: 'approved' })
    .populate('owner', 'name avatar location ratingAverage ratingCount')
    .lean();

  const nearby = items
    .filter(item => itemFilterDistance(item, latNum, lngNum, radiusNum))
    .map(item => sanitizeItem(item));

  res.json({ items: nearby });
});
