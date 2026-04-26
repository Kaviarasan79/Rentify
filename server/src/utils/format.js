import { publicUser } from './publicUser.js';

export function toNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function parseJsonField(value, fallback = null) {
  if (value == null || value === '') {
    return fallback;
  }

  if (typeof value !== 'string') {
    return value;
  }

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function normalizeLocation(input = {}) {
  return {
    city: input.city || '',
    state: input.state || '',
    country: input.country || '',
    address: input.address || '',
    lat: input.lat === '' || input.lat == null ? null : toNumber(input.lat, null),
    lng: input.lng === '' || input.lng == null ? null : toNumber(input.lng, null)
  };
}

export function normalizeImages(files = [], existingImages = []) {
  const mappedExisting = Array.isArray(existingImages)
    ? existingImages
        .filter(Boolean)
        .map(image =>
          typeof image === 'string'
            ? { url: image, publicId: '', caption: '' }
            : {
                url: image.url,
                publicId: image.publicId || '',
                caption: image.caption || ''
              }
        )
    : [];

  const mappedFiles = files.map(file => ({
    url: `/uploads/${file.filename}`,
    publicId: file.filename,
    caption: ''
  }));

  return [...mappedExisting, ...mappedFiles];
}

export function normalizeTags(input) {
  if (Array.isArray(input)) {
    return input.map(tag => String(tag).trim()).filter(Boolean);
  }

  if (typeof input === 'string' && input.trim()) {
    return input
      .split(',')
      .map(tag => tag.trim())
      .filter(Boolean);
  }

  return [];
}

export function sanitizeItem(item) {
  if (!item) {
    return null;
  }

  const doc = typeof item.toObject === 'function' ? item.toObject() : item;
  if (doc.owner) {
    doc.owner = publicUser(doc.owner);
  }
  return doc;
}

export function applyProfileUpdates(user, payload = {}) {
  const fields = ['name', 'bio', 'avatar', 'isActive'];
  fields.forEach(field => {
    if (payload[field] !== undefined) {
      user[field] = payload[field];
    }
  });

  if (payload.location) {
    user.location = normalizeLocation(payload.location);
  }

  if (payload.contact) {
    user.contact = {
      phone: payload.contact.phone || '',
      whatsapp: payload.contact.whatsapp || ''
    };
  }
}
