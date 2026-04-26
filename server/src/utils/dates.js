export function parseDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function isRangeOverlapping(startA, endA, startB, endB) {
  return startA <= endB && endA >= startB;
}

export function calculateBookingDays(startDate, endDate) {
  const start = parseDate(startDate);
  const end = parseDate(endDate);

  if (!start || !end) {
    return 0;
  }

  const msPerDay = 1000 * 60 * 60 * 24;
  const diff = Math.max(end.getTime() - start.getTime(), 0);
  return Math.max(1, Math.ceil(diff / msPerDay) || 1);
}

export function toDateRange(startDate, endDate) {
  const start = parseDate(startDate);
  const end = parseDate(endDate);
  if (!start || !end) {
    return null;
  }
  return { start, end };
}
