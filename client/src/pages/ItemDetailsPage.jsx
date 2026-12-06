import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  Heart,
  MapPin,
  MessageSquare,
  PencilLine,
  Sparkles,
  ShieldCheck,
  Star
} from 'lucide-react';
import { apiRequest, buildImageUrl } from '../lib/api.js';
import { formatCurrency, formatDate, formatDateRange, formatLocation, formatRating } from '../lib/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ItemCard } from '../components/ItemCard.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { MapPreview } from '../components/MapPreview.jsx';
import { RatingStars } from '../components/RatingStars.jsx';

function toggleItemFavorite(items, itemId) {
  return items.map(item =>
    String(item._id) === String(itemId) ? { ...item, isFavorite: !item.isFavorite } : item
  );
}

export default function ItemDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [item, setItem] = useState(null);
  const [reviews, setReviews] = useState({ itemReviews: [], ownerReviews: [] });
  const [availability, setAvailability] = useState([]);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('item');

  useEffect(() => {
    let active = true;

    async function loadItem() {
      setLoading(true);
      setError('');
      try {
        const itemData = await apiRequest(`/items/${id}`);
        const detail = itemData.item;
        if (!active) return;
        setItem(detail);

        const [reviewData, bookingData, relatedData] = await Promise.all([
          apiRequest(`/items/${id}/reviews`),
          apiRequest(`/items/${id}/bookings`),
          detail?.category ? apiRequest(`/items?category=${encodeURIComponent(detail.category)}&limit=4`) : Promise.resolve({ items: [] })
        ]);

        if (!active) return;
        setReviews(reviewData);
        setAvailability(bookingData.blockedDates || []);
        setRelated((relatedData.items || []).filter(entry => String(entry._id) !== String(id)));
      } catch (err) {
        if (active) {
          setError(err.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadItem();

    return () => {
      active = false;
    };
  }, [id]);

  async function toggleFavorite() {
    if (!user) {
      navigate('/login');
      return;
    }

    await apiRequest(`/items/${item._id}/favorite`, {
      method: item.isFavorite ? 'DELETE' : 'PATCH'
    });

    setItem(current => ({ ...current, isFavorite: !current.isFavorite }));
  }

  const bookingRanges = useMemo(() => availability || [], [availability]);
  const images = item?.images || [];

  if (loading) {
    return (
      <div className="page-shell">
        <div className="card-surface h-[36rem] animate-pulse" />
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="page-shell">
        <EmptyState
          title="Item unavailable"
          description={error || 'We could not find this item.'}
          actionLabel="Browse listings"
          actionTo="/browse"
        />
      </div>
    );
  }

  const owner = item.owner || {};

  return (
    <div className="page-shell space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">Item details</p>
          <h1 className="mt-2 font-display text-4xl text-ink">{item.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-500">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-4 w-4" />
              {formatLocation(item.location)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Star className="h-4 w-4 fill-brand-500 text-brand-500" />
              {formatRating(item.ratingAverage, item.ratingCount)}
            </span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-4 w-4" />
              Verified owner
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {item.owner?._id && user && String(item.owner._id) === String(user._id) ? (
            <Link
              to={`/items/${item._id}/edit`}
              className="inline-flex items-center gap-2 rounded-full border border-sand bg-white px-5 py-3 text-sm font-semibold text-slate-700"
            >
              <PencilLine className="h-4 w-4" />
              Edit listing
            </Link>
          ) : (
            <Link
              to={`/bookings/new/${item._id}`}
              className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white"
            >
              Book now
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
          <button
            onClick={toggleFavorite}
            className="inline-flex items-center gap-2 rounded-full border border-sand bg-white px-5 py-3 text-sm font-semibold text-slate-700"
          >
            <Heart className={item.isFavorite ? 'h-4 w-4 fill-brand-500 text-brand-500' : 'h-4 w-4'} />
            {item.isFavorite ? 'Saved' : 'Save'}
          </button>
        </div>
      </div>

      <section className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <div className="overflow-hidden rounded-[2rem] border border-white/70 bg-white shadow-soft">
            {images.length ? (
              <div className="grid gap-1 md:grid-cols-[1.4fr_0.6fr]">
                <img
                  src={buildImageUrl(images[0].url)}
                  alt={item.title}
                  className="h-[28rem] w-full object-cover"
                />
                <div className="grid gap-1">
                  {images.slice(1, 4).map(image => (
                    <img
                      key={image.url}
                      src={buildImageUrl(image.url)}
                      alt={item.title}
                      className="h-[9.2rem] w-full object-cover"
                    />
                  ))}
                  {!images.slice(1, 4).length ? (
                    <div className="flex h-[9.2rem] items-center justify-center text-sm text-slate-400">
                      More photos on request
                    </div>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="flex h-[28rem] items-center justify-center bg-mist text-slate-500">
                No photos available
              </div>
            )}
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <div className="card-surface p-6">
              <h2 className="font-display text-2xl text-ink">About this item</h2>
              <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                {item.description}
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {Array.isArray(item.tags)
                  ? item.tags.map(tag => (
                      <span
                        key={tag}
                        className="rounded-full bg-mist px-3 py-1 text-xs font-semibold text-slate-600"
                      >
                        {tag}
                      </span>
                    ))
                  : null}
              </div>
            </div>

            <div className="card-surface space-y-4 p-6">
              <h2 className="font-display text-2xl text-ink">Owner</h2>
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-brand-100 text-xl font-bold text-brand-700">
                  {owner.avatar ? (
                    <img src={buildImageUrl(owner.avatar)} alt={owner.name} className="h-full w-full object-cover" />
                  ) : (
                    (owner.name || 'O')
                      .split(' ')
                      .map(part => part[0])
                      .slice(0, 2)
                      .join('')
                  )}
                </div>
                <div>
                  <div className="font-semibold text-ink">{owner.name}</div>
                  <div className="text-sm text-slate-500">{owner.bio || 'Friendly local owner'}</div>
                </div>
              </div>

              <div className="grid gap-3 text-sm text-slate-600">
                <div className="flex items-center justify-between rounded-2xl bg-mist px-4 py-3">
                  <span>Rating</span>
                  <span className="font-semibold text-ink">
                    {formatRating(owner.ratingAverage, owner.ratingCount)}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-2xl bg-mist px-4 py-3">
                  <span>Contact</span>
                  <span className="font-semibold text-ink">
                    {owner.contact?.phone || owner.contact?.whatsapp || 'Hidden'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <div className="card-surface p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl text-ink">Availability</h2>
                <CalendarClock className="h-5 w-5 text-brand-500" />
              </div>
              <div className="mt-4 space-y-3 text-sm text-slate-600">
                <div className="rounded-2xl bg-mist px-4 py-3">
                  Listing window: {formatDateRange(item.availability?.startDate, item.availability?.endDate)}
                </div>
                {bookingRanges.length ? (
                  bookingRanges.map(range => (
                    <div key={`${range.startDate}-${range.endDate}`} className="rounded-2xl border border-sand px-4 py-3">
                      {formatDate(range.startDate)} to {formatDate(range.endDate)}
                      <span className="ml-2 rounded-full bg-brand-50 px-2 py-1 text-xs font-semibold text-brand-700">
                        {range.status}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl border border-dashed border-sand px-4 py-8 text-center text-slate-500">
                    This item is currently available on open dates.
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <MapPreview location={item.location} />
              <div className="card-surface p-6 text-sm text-slate-500">
                Chat unlocks after a booking is created and confirmed. Head to your dashboard or messages
                once the reservation is active.
              </div>
            </div>
          </div>

          <div className="card-surface p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">
                  Reviews
                </p>
                <h2 className="mt-2 font-display text-2xl text-ink">What people are saying</h2>
              </div>
              <div className="flex rounded-full bg-mist p-1 text-sm font-semibold">
                <button
                  onClick={() => setTab('item')}
                  className={`rounded-full px-4 py-2 ${tab === 'item' ? 'bg-white shadow-sm' : 'text-slate-500'}`}
                >
                  Item
                </button>
                <button
                  onClick={() => setTab('owner')}
                  className={`rounded-full px-4 py-2 ${tab === 'owner' ? 'bg-white shadow-sm' : 'text-slate-500'}`}
                >
                  Owner
                </button>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              {tab === 'item' ? (
                reviews.itemReviews?.length ? (
                  reviews.itemReviews.map(review => (
                    <div key={review._id} className="rounded-3xl border border-sand p-4">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-100 font-semibold text-brand-700">
                            {review.reviewer?.name?.[0] || 'R'}
                          </div>
                          <div>
                            <div className="font-semibold text-ink">{review.reviewer?.name || 'Reviewer'}</div>
                            <div className="text-xs text-slate-500">{formatDate(review.createdAt)}</div>
                          </div>
                        </div>
                        <RatingStars value={review.rating} />
                      </div>
                      <p className="mt-3 text-sm leading-6 text-slate-600">{review.comment}</p>
                    </div>
                  ))
                ) : (
                  <div className="rounded-3xl border border-dashed border-sand p-8 text-center text-slate-500">
                    No item reviews yet.
                  </div>
                )
              ) : reviews.ownerReviews?.length ? (
                reviews.ownerReviews.map(review => (
                  <div key={review._id} className="rounded-3xl border border-sand p-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-100 font-semibold text-brand-700">
                          {review.reviewer?.name?.[0] || 'R'}
                        </div>
                        <div>
                          <div className="font-semibold text-ink">{review.reviewer?.name || 'Reviewer'}</div>
                          <div className="text-xs text-slate-500">{formatDate(review.createdAt)}</div>
                        </div>
                      </div>
                      <RatingStars value={review.rating} />
                    </div>
                    <p className="mt-3 text-sm leading-6 text-slate-600">{review.comment}</p>
                  </div>
                ))
              ) : (
                <div className="rounded-3xl border border-dashed border-sand p-8 text-center text-slate-500">
                  No owner reviews yet.
                </div>
              )}
            </div>
          </div>
        </div>

        <aside className="space-y-6">
          <div className="card-surface space-y-5 p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold uppercase tracking-[0.2em] text-brand-600">Pricing</div>
                <div className="mt-1 font-display text-3xl text-ink">{formatCurrency(item.pricePerDay)}/day</div>
              </div>
              <div className="rounded-2xl bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700">
                {item.condition}
              </div>
            </div>
            <div className="grid gap-3 text-sm text-slate-600">
              <div className="flex items-center justify-between rounded-2xl bg-mist px-4 py-3">
                <span>Deposit</span>
                <span className="font-semibold text-ink">{formatCurrency(item.deposit)}</span>
              </div>
              <div className="flex items-center justify-between rounded-2xl bg-mist px-4 py-3">
                <span>Category</span>
                <span className="font-semibold text-ink">{item.category}</span>
              </div>
              <div className="flex items-center justify-between rounded-2xl bg-mist px-4 py-3">
                <span>Available quantity</span>
                <span className="font-semibold text-ink">{item.quantity || 1}</span>
              </div>
              <div className="flex items-center justify-between rounded-2xl bg-mist px-4 py-3">
                <span>Listings window</span>
                <span className="font-semibold text-ink">{item.status}</span>
              </div>
            </div>
            <Link
              to={`/bookings/new/${item._id}`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-ink px-5 py-4 text-sm font-semibold text-white"
            >
              Reserve item
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              onClick={toggleFavorite}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-sand bg-white px-5 py-4 text-sm font-semibold text-slate-700"
            >
              <Heart className={item.isFavorite ? 'h-4 w-4 fill-brand-500 text-brand-500' : 'h-4 w-4'} />
              {item.isFavorite ? 'Saved to favorites' : 'Save to wishlist'}
            </button>
          </div>

          <div className="card-surface p-6">
            <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">
              <MessageSquare className="h-4 w-4" />
              Chat flow
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              When a booking is confirmed, the renter and owner can chat in the Messages page to coordinate
              pickup, handoff, and questions.
            </p>
            <Link
              to={user ? '/messages' : '/login'}
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-ink"
            >
              Open messages
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="card-surface p-6">
            <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">
              <Sparkles className="h-4 w-4" />
              Related
            </div>
            <div className="mt-4 space-y-4">
              {related.length ? (
                related.slice(0, 3).map(entry => (
                  <ItemCard key={entry._id} item={entry} />
                ))
              ) : (
                <p className="text-sm text-slate-500">No related items found.</p>
              )}
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}
