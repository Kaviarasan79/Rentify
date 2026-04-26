import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, BookOpen, CalendarCheck2, Heart, MessageSquare, PlusCircle, Sparkles, Wallet } from 'lucide-react';
import { apiRequest, buildImageUrl } from '../lib/api.js';
import { formatCurrency, formatDate, formatDateRange, formatLocation, formatRating } from '../lib/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import { StatCard } from '../components/StatCard.jsx';
import { ItemCard } from '../components/ItemCard.jsx';
import { EmptyState } from '../components/EmptyState.jsx';

function toggleItemFavorite(items, itemId) {
  return items.map(item =>
    String(item._id) === String(itemId) ? { ...item, isFavorite: !item.isFavorite } : item
  );
}

function SectionTitle({ label, title, action }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">{label}</p>
        <h2 className="mt-2 font-display text-3xl text-ink">{title}</h2>
      </div>
      {action}
    </div>
  );
}

function StatusChip({ value }) {
  const tone =
    value === 'paid' || value === 'confirmed' || value === 'approved'
      ? 'bg-emerald-50 text-emerald-700'
      : value === 'pending' || value === 'unpaid'
        ? 'bg-amber-50 text-amber-700'
        : 'bg-slate-100 text-slate-600';

  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${tone}`}>{value}</span>;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setError('');
      try {
        const response = await apiRequest('/dashboard/me');
        if (active) {
          setData(response);
        }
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

    loadDashboard();

    return () => {
      active = false;
    };
  }, []);

  async function toggleFavorite(item) {
    await apiRequest(`/items/${item._id}/favorite`, {
      method: item.isFavorite ? 'DELETE' : 'PATCH'
    });
    setData(current => ({
      ...current,
      summary: {
        ...current.summary,
        favorites: toggleItemFavorite(current.summary.favorites, item._id)
      },
      recommendations: toggleItemFavorite(current.recommendations, item._id)
    }));
  }

  if (loading) {
    return (
      <div className="page-shell">
        <div className="card-surface h-[34rem] animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="page-shell">
        <EmptyState
          title="Dashboard unavailable"
          description={error || 'We could not load your dashboard right now.'}
          actionLabel="Go home"
          actionTo="/"
        />
      </div>
    );
  }

  const { profile, summary, recommendations, recentReviews, reviewAverage, transactions } = data;

  return (
    <div className="page-shell space-y-8">
      <section className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="card-surface p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">Dashboard</p>
              <h1 className="mt-2 font-display text-4xl text-ink">Welcome back, {user?.name || profile?.name}</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                Track listings, bookings, favorites, and conversations from one place.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/items/new"
                className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-3 text-sm font-semibold text-white"
              >
                <PlusCircle className="h-4 w-4" />
                New listing
              </Link>
              <Link
                to="/messages"
                className="inline-flex items-center gap-2 rounded-full border border-sand bg-white px-4 py-3 text-sm font-semibold text-slate-700"
              >
                <MessageSquare className="h-4 w-4" />
                Messages
              </Link>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Active listings" value={summary.stats.activeListings} helper="Approved items" />
            <StatCard label="Current rentals" value={summary.stats.activeRentals} helper="Confirmed or active" tone="accent" />
            <StatCard label="Favorites" value={summary.stats.favoritesCount} helper="Saved items" />
            <StatCard label="Average rating" value={reviewAverage || profile?.ratingAverage || 0} helper="From owners and renters" tone="warm" />
          </div>
        </div>

        <div className="card-surface p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">Profile</p>
              <h2 className="mt-2 font-display text-3xl text-ink">{profile?.name}</h2>
            </div>
            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-brand-100 text-xl font-bold text-brand-700">
              {profile?.avatar ? (
                <img src={buildImageUrl(profile.avatar)} alt={profile.name} className="h-full w-full object-cover" />
              ) : (
                profile?.name?.[0] || 'R'
              )}
            </div>
          </div>

          <div className="mt-5 space-y-3 text-sm text-slate-600">
            <div className="flex items-center justify-between rounded-2xl bg-mist px-4 py-3">
              <span>Location</span>
              <span className="font-semibold text-ink">{formatLocation(profile?.location)}</span>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-mist px-4 py-3">
              <span>Listings count</span>
              <span className="font-semibold text-ink">{summary.stats.activeListings + summary.stats.pendingListings}</span>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-mist px-4 py-3">
              <span>Wallet balance</span>
              <span className="font-semibold text-ink">{formatCurrency(profile?.walletBalance || 0)}</span>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/profile" className="rounded-full bg-brand-500 px-4 py-2 text-sm font-semibold text-white">
              Edit profile
            </Link>
            {profile?.role === 'admin' ? (
              <Link to="/admin" className="rounded-full border border-sand px-4 py-2 text-sm font-semibold text-slate-700">
                Admin panel
              </Link>
            ) : null}
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <SectionTitle
          label="Listings"
          title="Your items"
          action={
            <Link to="/items/new" className="text-sm font-semibold text-ink">
              Add another item
            </Link>
          }
        />
        {summary.items.length ? (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {summary.items.map(item => (
              <ItemCard key={item._id} item={item} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No listings yet"
            description="Add your first item to start earning from unused household gear."
            actionLabel="Create listing"
            actionTo="/items/new"
          />
        )}
      </section>

      <section className="grid gap-8 xl:grid-cols-2">
        <div className="space-y-6">
          <SectionTitle
            label="Bookings"
            title="Rentals as renter"
            action={<Link to="/browse" className="text-sm font-semibold text-ink">Find more items</Link>}
          />
          <div className="card-surface overflow-hidden">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-mist text-slate-500">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Dates</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Total</th>
                </tr>
              </thead>
              <tbody>
                {summary.renterBookings.length ? (
                  summary.renterBookings.map(booking => (
                    <tr key={booking._id} className="border-t border-sand">
                      <td className="px-4 py-4">
                        <div className="font-semibold text-ink">{booking.item?.title || 'Item'}</div>
                        <div className="text-xs text-slate-500">{booking.item?.category}</div>
                      </td>
                      <td className="px-4 py-4 text-slate-600">
                        {formatDateRange(booking.startDate, booking.endDate)}
                      </td>
                      <td className="px-4 py-4">
                        <StatusChip value={booking.status} />
                      </td>
                      <td className="px-4 py-4 font-semibold text-ink">{formatCurrency(booking.total)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td className="px-4 py-6 text-slate-500" colSpan={4}>
                      No current rentals yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-6">
          <SectionTitle label="Owner view" title="Bookings on your items" />
          <div className="card-surface overflow-hidden">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-mist text-slate-500">
                <tr>
                  <th className="px-4 py-3">Renter</th>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Payment</th>
                </tr>
              </thead>
              <tbody>
                {summary.ownerBookings.length ? (
                  summary.ownerBookings.map(booking => (
                    <tr key={booking._id} className="border-t border-sand">
                      <td className="px-4 py-4">
                        <div className="font-semibold text-ink">{booking.renter?.name || 'Renter'}</div>
                        <div className="text-xs text-slate-500">{booking.renter?.location?.city}</div>
                      </td>
                      <td className="px-4 py-4 text-slate-600">{booking.item?.title}</td>
                      <td className="px-4 py-4">
                        <StatusChip value={booking.status} />
                      </td>
                      <td className="px-4 py-4 text-slate-600">{booking.paymentStatus}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td className="px-4 py-6 text-slate-500" colSpan={4}>
                      No owner bookings yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="grid gap-8 xl:grid-cols-[1fr_0.9fr]">
        <div className="space-y-6">
          <SectionTitle label="Favorites" title="Saved items" />
          {summary.favorites.length ? (
            <div className="grid gap-6 md:grid-cols-2">
              {summary.favorites.map(item => (
                <ItemCard key={item._id} item={item} onToggleFavorite={toggleFavorite} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="Nothing saved yet"
              description="Tap the heart on any listing to add it to your favorites."
              actionLabel="Browse listings"
              actionTo="/browse"
            />
          )}
        </div>

        <div className="space-y-6">
          <SectionTitle label="Recommendations" title="Items you may like" />
          {recommendations.length ? (
            <div className="grid gap-6">
              {recommendations.map(item => (
                <ItemCard key={item._id} item={item} onToggleFavorite={toggleFavorite} />
              ))}
            </div>
          ) : (
            <EmptyState title="No recommendations yet" description="Book or save a few items and this section will get smarter." />
          )}
        </div>
      </section>

      <section className="grid gap-8 xl:grid-cols-2">
        <div className="space-y-6">
          <SectionTitle label="Notifications" title="Recent alerts" />
          <div className="card-surface divide-y divide-sand overflow-hidden">
            {summary.notifications.length ? (
              summary.notifications.map(notification => (
                <div key={notification._id} className="px-4 py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="font-semibold text-ink">{notification.title}</div>
                      <p className="mt-1 text-sm text-slate-500">{notification.body}</p>
                    </div>
                    <Bell className="h-4 w-4 text-brand-500" />
                  </div>
                </div>
              ))
            ) : (
              <div className="px-4 py-6 text-sm text-slate-500">No notifications yet.</div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <SectionTitle label="Activity" title="Reviews and transactions" />
          <div className="space-y-4">
            {recentReviews.length ? (
              recentReviews.map(review => (
                <div key={review._id} className="card-surface p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="font-semibold text-ink">{review.reviewer?.name || 'Reviewer'}</div>
                      <div className="text-xs text-slate-500">{formatDate(review.createdAt)}</div>
                    </div>
                    <div className="rounded-full bg-mist px-3 py-1 text-sm font-semibold text-ink">
                      {review.rating}/5
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-slate-600">{review.comment}</p>
                </div>
              ))
            ) : (
              <EmptyState title="No reviews yet" description="Completed bookings will surface here after guests rate your items." />
            )}
          </div>

          <div className="card-surface overflow-hidden">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-mist text-slate-500">
                <tr>
                  <th className="px-4 py-3">Provider</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length ? (
                  transactions.map(transaction => (
                    <tr key={transaction._id} className="border-t border-sand">
                      <td className="px-4 py-4 text-slate-600">{transaction.provider}</td>
                      <td className="px-4 py-4 font-semibold text-ink">{formatCurrency(transaction.amount)}</td>
                      <td className="px-4 py-4">
                        <StatusChip value={transaction.status} />
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3} className="px-4 py-6 text-slate-500">
                      No transactions yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
