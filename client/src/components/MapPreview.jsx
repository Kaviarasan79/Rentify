export function MapPreview({ location }) {
  return (
    <div className="overflow-hidden rounded-[1.5rem] border border-sand bg-white shadow-soft">
      <div className="bg-mist px-5 py-6">
        <div className="text-sm font-semibold uppercase tracking-[0.2em] text-brand-600">Location</div>
        <div className="mt-2 font-display text-xl text-ink">
          {[location?.landmark, location?.address, location?.city, location?.state, location?.country]
            .filter(Boolean)
            .join(', ') || 'Location not provided'}
        </div>
      </div>
    </div>
  );
}
