export function formatCurrency(amount, currency = 'INR') {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0
  }).format(Number(amount || 0));
}

export function formatShortCurrency(amount) {
  return formatCurrency(amount).replace('.00', '');
}

export function formatDate(date) {
  if (!date) return '';
  return new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(new Date(date));
}

export function formatDateRange(startDate, endDate) {
  if (!startDate || !endDate) return '';
  return `${formatDate(startDate)} - ${formatDate(endDate)}`;
}

export function formatLocation(location = {}) {
  return [location.city, location.state, location.country].filter(Boolean).join(', ');
}

export function formatRating(rating, count) {
  const safeRating = Number(rating || 0).toFixed(1);
  const suffix = count ? ` (${count})` : '';
  return `${safeRating}/5${suffix}`;
}

export function formatDistance(distanceKm) {
  if (distanceKm == null) return '';
  return distanceKm < 1
    ? `${Math.round(distanceKm * 1000)} m away`
    : `${distanceKm.toFixed(1)} km away`;
}
