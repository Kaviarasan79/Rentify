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
    country: 'India',
    address: input.address || '',
    landmark: input.landmark || ''
  };
}

export function normalizeIndianPhone(value = '') {
  const digits = String(value).replace(/\D/g, '');
  if (!digits) return '';
  const nationalNumber = digits.startsWith('91') ? digits.slice(2) : digits;
  return `+91 ${nationalNumber}`;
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
      phone: normalizeIndianPhone(payload.contact.phone),
      whatsapp: normalizeIndianPhone(payload.contact.whatsapp)
    };
  }
}
