import { Heart, MapPin, Star, Clock3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buildImageUrl } from '../lib/api.js';
import { formatCurrency, formatLocation, formatRating } from '../lib/format.js';

export function ItemCard({ item, onToggleFavorite }) {
  const image = item.images?.[0]?.url || '';

  return (
    <article className="group overflow-hidden rounded-[1.75rem] border border-white/70 bg-white shadow-soft transition hover:-translate-y-1 hover:shadow-lift">
      <Link to={`/items/${item._id}`} className="block">
        <div className="relative aspect-[4/3] overflow-hidden bg-sand">
          {image ? (
            <img
              src={buildImageUrl(image)}
              alt={item.title}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              No image
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-transparent to-transparent" />
          <div className="absolute left-4 top-4 flex gap-2">
            {item.isFeatured ? (
              <span className="rounded-full bg-brand-500 px-3 py-1 text-xs font-bold text-white shadow-soft">
                Featured
              </span>
            ) : null}
            <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-slate-700">
              {item.category}
            </span>
          </div>
          {onToggleFavorite ? (
            <button
              type="button"
              onClick={e => {
                e.preventDefault();
                onToggleFavorite(item);
              }}
              className="absolute right-4 top-4 rounded-full bg-white/90 p-2 text-slate-700 shadow-sm transition hover:bg-white hover:text-brand-600"
              aria-label="Toggle favorite"
            >
              <Heart className={item.isFavorite ? 'h-4 w-4 fill-current text-brand-500' : 'h-4 w-4'} />
            </button>
          ) : null}
        </div>
      </Link>

      <div className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <Link to={`/items/${item._id}`} className="text-lg font-extrabold leading-tight text-ink">
              {item.title}
            </Link>
            <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
              <MapPin className="h-4 w-4" />
              {formatLocation(item.location)}
            </p>
          </div>
          <div className="text-right">
            <div className="text-lg font-extrabold text-ink">{formatCurrency(item.pricePerDay)}/day</div>
            <div className="text-xs text-slate-500">{item.deposit ? `Deposit ${formatCurrency(item.deposit)}` : 'No deposit'}</div>
          </div>
        </div>

        <p className="line-clamp-2 text-sm leading-6 text-slate-600">{item.description}</p>

        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="inline-flex items-center gap-1 font-semibold text-ink">
            <Star className="h-4 w-4 fill-brand-500 text-brand-500" />
            {formatRating(item.ratingAverage, item.ratingCount)}
          </span>
          <span className="inline-flex items-center gap-1 text-slate-500">
            <Clock3 className="h-4 w-4" />
            Instant booking
          </span>
        </div>
      </div>
    </article>
  );
}
