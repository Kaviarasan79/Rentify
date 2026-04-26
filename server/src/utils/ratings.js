export function roundRating(value) {
  return Math.round((Number(value) || 0) * 10) / 10;
}

export async function refreshRatingStats(model, query, field = 'ratingAverage') {
  const docs = await model.find(query).lean();
  const count = docs.length;
  const average =
    count > 0
      ? docs.reduce((sum, doc) => sum + Number(doc.rating || 0), 0) / count
      : 0;

  return {
    count,
    average: roundRating(average),
    field
  };
}
