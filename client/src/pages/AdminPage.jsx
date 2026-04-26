import { useEffect, useState } from 'react';
import { ShieldCheck, Users, ClipboardList, ReceiptText, Check, X } from 'lucide-react';
import { apiRequest, buildImageUrl } from '../lib/api.js';
import { StatCard } from '../components/StatCard.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { formatCurrency, formatDate, formatLocation, formatRating } from '../lib/format.js';

function StatusChip({ value }) {
  const tone =
    value === 'approved' || value === 'succeeded'
      ? 'bg-emerald-50 text-emerald-700'
      : value === 'pending' || value === 'initiated'
        ? 'bg-amber-50 text-amber-700'
        : 'bg-slate-100 text-slate-600';
  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${tone}`}>{value}</span>;
}

export default function AdminPage() {
  const [data, setData] = useState({
    stats: null,
    recentUsers: [],
    recentItems: [],
    users: [],
    listings: [],
    transactions: []
  });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('users');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadAdmin() {
      setLoading(true);
      setError('');
      try {
        const [stats, users, listings, transactions] = await Promise.all([
          apiRequest('/admin/stats'),
          apiRequest('/admin/users?limit=20'),
          apiRequest('/admin/listings?limit=20'),
          apiRequest('/admin/transactions')
        ]);

        if (active) {
          setData({
            stats: stats.stats,
            recentUsers: stats.recentUsers || [],
            recentItems: stats.recentItems || [],
            users: users.users || [],
            listings: listings.items || [],
            transactions: transactions.transactions || []
          });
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

    loadAdmin();

    return () => {
      active = false;
    };
  }, []);

  async function updateUser(userId, payload) {
    try {
      const response = await apiRequest(`/admin/users/${userId}`, {
        method: 'PATCH',
        body: payload
      });
      setData(current => ({
        ...current,
        users: current.users.map(user => (String(user._id) === String(userId) ? response.user : user))
      }));
    } catch (err) {
      setError(err.message);
    }
  }

  async function approveListing(listingId, status, isFeatured = undefined) {
    try {
      const response = await apiRequest(`/admin/listings/${listingId}/approval`, {
        method: 'PATCH',
        body: {
          status,
          ...(isFeatured === undefined ? {} : { isFeatured })
        }
      });
      setData(current => ({
        ...current,
        listings: current.listings.map(listing =>
          String(listing._id) === String(listingId) ? response.item : listing
        )
      }));
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return (
      <div className="page-shell">
        <div className="card-surface h-[32rem] animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-shell">
        <EmptyState title="Admin panel unavailable" description={error} actionLabel="Back home" actionTo="/" />
      </div>
    );
  }

  const { stats, users, listings, transactions, recentUsers, recentItems } = data;

  return (
    <div className="page-shell space-y-8">
      <section className="card-surface p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">Admin</p>
            <h1 className="mt-2 font-display text-4xl text-ink">Operations dashboard</h1>
            <p className="mt-2 text-sm text-slate-500">
              Manage users, approve listings, review transactions, and watch platform health at a glance.
            </p>
          </div>
          <div className="rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white">
            {recentUsers.length} recent signups
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Users" value={stats?.usersCount || 0} helper="Registered users" />
          <StatCard label="Listings" value={stats?.itemsCount || 0} helper="All items" tone="accent" />
          <StatCard label="Pending listings" value={stats?.pendingItems || 0} helper="Need review" />
          <StatCard label="Revenue" value={formatCurrency(stats?.totalRevenue || 0)} helper="Gross booked value" tone="warm" />
        </div>
      </section>

      <section className="grid gap-8 xl:grid-cols-3">
        <div className="card-surface p-6 xl:col-span-2">
          <div className="mb-5 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-brand-500" />
            <h2 className="font-display text-2xl text-ink">Management tabs</h2>
          </div>

          <div className="mb-6 flex flex-wrap gap-2 rounded-full bg-mist p-1">
            {[
              ['users', 'Users', Users],
              ['listings', 'Listings', ClipboardList],
              ['transactions', 'Transactions', ReceiptText]
            ].map(([value, label, Icon]) => (
              <button
                key={value}
                onClick={() => setTab(value)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${
                  tab === value ? 'bg-white text-ink shadow-sm' : 'text-slate-500'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>

          {tab === 'users' ? (
            <div className="overflow-hidden rounded-[1.5rem] border border-sand">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-mist text-slate-500">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.length ? (
                    users.map(user => (
                      <tr key={user._id} className="border-t border-sand">
                        <td className="px-4 py-4">
                          <div className="font-semibold text-ink">{user.name}</div>
                          <div className="text-xs text-slate-500">{user.email}</div>
                          <div className="text-xs text-slate-500">{formatLocation(user.location)}</div>
                        </td>
                        <td className="px-4 py-4">
                          <select
                            value={user.role}
                            onChange={event => updateUser(user._id, { role: event.target.value })}
                            className="rounded-2xl border border-sand bg-mist px-3 py-2 outline-none"
                          >
                            <option value="user">user</option>
                            <option value="admin">admin</option>
                          </select>
                        </td>
                        <td className="px-4 py-4">
                          <StatusChip value={user.isActive ? 'active' : 'disabled'} />
                        </td>
                        <td className="px-4 py-4">
                          <button
                            onClick={() => updateUser(user._id, { isActive: !user.isActive })}
                            className="inline-flex items-center gap-2 rounded-full bg-ink px-3 py-2 text-xs font-semibold text-white"
                          >
                            {user.isActive ? <X className="h-3 w-3" /> : <Check className="h-3 w-3" />}
                            {user.isActive ? 'Disable' : 'Enable'}
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-slate-500">
                        No users found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : null}

          {tab === 'listings' ? (
            <div className="overflow-hidden rounded-[1.5rem] border border-sand">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-mist text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Listing</th>
                    <th className="px-4 py-3">Owner</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {listings.length ? (
                    listings.map(listing => (
                      <tr key={listing._id} className="border-t border-sand">
                        <td className="px-4 py-4">
                          <div className="font-semibold text-ink">{listing.title}</div>
                          <div className="text-xs text-slate-500">{listing.category}</div>
                          <div className="text-xs text-slate-500">{formatCurrency(listing.pricePerDay)}/day</div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="font-semibold text-ink">{listing.owner?.name}</div>
                          <div className="text-xs text-slate-500">{formatLocation(listing.owner?.location)}</div>
                        </td>
                        <td className="px-4 py-4">
                          <StatusChip value={listing.status} />
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => approveListing(listing._id, 'approved', true)}
                              className="rounded-full bg-emerald-600 px-3 py-2 text-xs font-semibold text-white"
                            >
                              Approve + feature
                            </button>
                            <button
                              onClick={() => approveListing(listing._id, 'approved', false)}
                              className="rounded-full bg-ink px-3 py-2 text-xs font-semibold text-white"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => approveListing(listing._id, 'rejected', false)}
                              className="rounded-full bg-brand-500 px-3 py-2 text-xs font-semibold text-white"
                            >
                              Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-slate-500">
                        No listings found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : null}

          {tab === 'transactions' ? (
            <div className="overflow-hidden rounded-[1.5rem] border border-sand">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-mist text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Payer</th>
                    <th className="px-4 py-3">Payee</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.length ? (
                    transactions.map(transaction => (
                      <tr key={transaction._id} className="border-t border-sand">
                        <td className="px-4 py-4 text-slate-600">{transaction.payer?.name}</td>
                        <td className="px-4 py-4 text-slate-600">{transaction.payee?.name}</td>
                        <td className="px-4 py-4 font-semibold text-ink">{formatCurrency(transaction.amount)}</td>
                        <td className="px-4 py-4">
                          <StatusChip value={transaction.status} />
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-slate-500">
                        No transactions yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>

        <div className="space-y-6">
          <div className="card-surface p-6">
            <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">
              <Users className="h-4 w-4" />
              Recent users
            </div>
            <div className="mt-4 space-y-3">
              {recentUsers.length ? (
                recentUsers.map(user => (
                  <div key={user._id} className="flex items-center justify-between rounded-2xl bg-mist px-4 py-3">
                    <div>
                      <div className="font-semibold text-ink">{user.name}</div>
                      <div className="text-xs text-slate-500">{user.email}</div>
                    </div>
                    <StatusChip value={user.role} />
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">No recent users.</p>
              )}
            </div>
          </div>

          <div className="card-surface p-6">
            <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">
              <ClipboardList className="h-4 w-4" />
              Recent items
            </div>
            <div className="mt-4 space-y-3">
              {recentItems.length ? (
                recentItems.map(item => (
                  <div key={item._id} className="rounded-2xl bg-mist px-4 py-3">
                    <div className="font-semibold text-ink">{item.title}</div>
                    <div className="text-xs text-slate-500">{item.category}</div>
                    <div className="mt-1 text-xs text-slate-500">{formatRating(item.ratingAverage, item.ratingCount)}</div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">No recent items.</p>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
