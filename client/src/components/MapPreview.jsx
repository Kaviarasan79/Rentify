export function MapPreview({ location }) {
  if (location?.lat == null || location?.lng == null) {
    return (
      <div className="rounded-[1.5rem] border border-sand bg-white p-5 text-sm text-slate-500 shadow-soft">
        Map preview is unavailable for this listing.
      </div>
    );
  }

  const lat = Number(location.lat);
  const lng = Number(location.lng);
  const bbox = `${lng - 0.02},${lat - 0.02},${lng + 0.02},${lat + 0.02}`;
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(
    bbox
  )}&layer=mapnik&marker=${encodeURIComponent(`${lat},${lng}`)}`;

  return (
    <div className="overflow-hidden rounded-[1.5rem] border border-sand bg-white shadow-soft">
      <iframe
        title="Listing location"
        src={src}
        className="h-72 w-full"
        loading="lazy"
      />
      <div className="border-t border-sand px-5 py-4 text-sm text-slate-600">
        {location.address || [location.city, location.state].filter(Boolean).join(', ')}
      </div>
    </div>
  );
}
