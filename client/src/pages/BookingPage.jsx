import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, CreditCard, CalendarDays, Truck, MessageSquare } from 'lucide-react';
import { apiRequest, buildImageUrl } from '../lib/api.js';
import { formatCurrency, formatDateRange } from '../lib/format.js';
import { EmptyState } from '../components/EmptyState.jsx';

function calculateDays(startDate, endDate) {
  if (!startDate || !endDate) return 0;
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const diff = Math.max(end.getTime() - start.getTime(), 0);
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
  return Math.max(1, days || 1);
}

export default function BookingPage() {
  const { itemId } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');
  const [pickupMethod, setPickupMethod] = useState('pickup');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [booking, setBooking] = useState(null);
  const [paymentResult, setPaymentResult] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadItem() {
      setLoading(true);
      try {
        const data = await apiRequest(`/items/${itemId}`);
        if (active) {
          setItem(data.item);
          const tomorrow = new Date(Date.now() + 1000 * 60 * 60 * 24);
          const dayAfter = new Date(Date.now() + 1000 * 60 * 60 * 24 * 2);
          setStartDate(tomorrow.toISOString().slice(0, 10));
          setEndDate(dayAfter.toISOString().slice(0, 10));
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

    loadItem();

    return () => {
      active = false;
    };
  }, [itemId]);

  const days = calculateDays(startDate, endDate);
  const subtotal = Number(((item?.pricePerDay || 0) * days).toFixed(2));
  const platformFee = Number(((subtotal * 8) / 100).toFixed(2));
  const total = subtotal;

  async function submitBooking(event) {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      const bookingResponse = await apiRequest('/bookings', {
        method: 'POST',
        body: {
          itemId,
          startDate,
          endDate,
          notes,
          pickupMethod,
          paymentProvider: 'mock'
        }
      });

      setBooking(bookingResponse.booking);

      const payment = await apiRequest('/payments/create-intent', {
        method: 'POST',
        body: { bookingId: bookingResponse.booking._id }
      });

      if (payment.provider === 'mock') {
        const confirmed = await apiRequest('/payments/confirm', {
          method: 'POST',
          body: {
            bookingId: bookingResponse.booking._id,
            provider: 'mock',
            providerRef: payment.transactionId || 'mock-success'
          }
        });

        setPaymentResult(confirmed);
        setTimeout(() => navigate('/dashboard'), 1200);
      } else {
        setPaymentResult(payment);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const summaryCards = useMemo(
    () => [
      ['Days', `${days}`],
      ['Subtotal', formatCurrency(subtotal)],
      ['Platform fee', formatCurrency(platformFee)],
      ['Total', formatCurrency(total)]
    ],
    [days, subtotal, platformFee, total]
  );

  if (loading) {
    return (
      <div className="page-shell">
        <div className="card-surface h-[32rem] animate-pulse" />
      </div>
    );
  }

  if (error && !item) {
    return (
      <div className="page-shell">
        <EmptyState title="Booking unavailable" description={error} actionLabel="Browse items" actionTo="/browse" />
      </div>
    );
  }

  if (!item) {
    return null;
  }

  return (
    <div className="page-shell grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="space-y-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">Booking</p>
          <h1 className="mt-2 font-display text-4xl text-ink">Reserve {item.title}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Choose your rental dates, review pricing, and complete payment securely.
          </p>
        </div>

        <form onSubmit={submitBooking} className="card-surface space-y-6 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Start date</span>
              <div className="flex items-center gap-3 rounded-2xl border border-sand bg-mist px-4 py-3">
                <CalendarDays className="h-5 w-5 text-slate-400" />
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={event => setStartDate(event.target.value)}
                  className="w-full bg-transparent outline-none"
                />
              </div>
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">End date</span>
              <div className="flex items-center gap-3 rounded-2xl border border-sand bg-mist px-4 py-3">
                <CalendarDays className="h-5 w-5 text-slate-400" />
                <input
                  type="date"
                  required
                  value={endDate}
                  onChange={event => setEndDate(event.target.value)}
                  className="w-full bg-transparent outline-none"
                />
              </div>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Pickup method</span>
              <div className="flex items-center gap-3 rounded-2xl border border-sand bg-mist px-4 py-3">
                <Truck className="h-5 w-5 text-slate-400" />
                <select
                  value={pickupMethod}
                  onChange={event => setPickupMethod(event.target.value)}
                  className="w-full bg-transparent outline-none"
                >
                  <option value="pickup">Pickup</option>
                  <option value="delivery">Delivery</option>
                </select>
              </div>
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Message to owner</span>
              <div className="flex items-center gap-3 rounded-2xl border border-sand bg-mist px-4 py-3">
                <MessageSquare className="h-5 w-5 text-slate-400" />
                <input
                  value={notes}
                  onChange={event => setNotes(event.target.value)}
                  placeholder="Need it for a quick project..."
                  className="w-full bg-transparent outline-none"
                />
              </div>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            {summaryCards.map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-mist px-4 py-3">
                <div className="text-xs uppercase tracking-[0.2em] text-slate-500">{label}</div>
                <div className="mt-1 font-semibold text-ink">{value}</div>
              </div>
            ))}
          </div>

          {error ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          {paymentResult?.provider === 'stripe' ? (
            <div className="rounded-2xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm text-brand-700">
              Stripe payment intent created. Wire the returned client secret into Stripe Elements for a
              fully hosted card flow.
            </div>
          ) : null}

          {paymentResult?.booking?.paymentStatus === 'paid' ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              Booking confirmed and payment captured successfully.
            </div>
          ) : null}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-ink px-5 py-4 text-sm font-semibold text-white transition hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <CreditCard className="h-4 w-4" />
            {saving ? 'Processing...' : 'Book and pay'}
          </button>
        </form>
      </div>

      <aside className="space-y-6">
        <div className="card-surface overflow-hidden">
          {item.images?.[0] ? (
            <img src={buildImageUrl(item.images[0].url)} alt={item.title} className="h-72 w-full object-cover" />
          ) : (
            <div className="flex h-72 items-center justify-center bg-mist text-slate-500">No image</div>
          )}
          <div className="space-y-4 p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="font-display text-3xl text-ink">{formatCurrency(item.pricePerDay)}/day</div>
                <div className="text-sm text-slate-500">{formatDateRange(item.availability?.startDate, item.availability?.endDate)}</div>
              </div>
              <div className="rounded-2xl bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700">
                {item.category}
              </div>
            </div>
            <p className="text-sm leading-6 text-slate-600">{item.description}</p>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              Secure booking summary
            </div>
          </div>
        </div>

        <div className="card-surface p-6">
          <h2 className="font-display text-2xl text-ink">How this works</h2>
          <div className="mt-4 space-y-4 text-sm text-slate-600">
            <div className="rounded-2xl bg-mist px-4 py-3">
              1. Create a booking request for your desired dates.
            </div>
            <div className="rounded-2xl bg-mist px-4 py-3">
              2. Complete payment. The owner receives their payout minus the platform fee.
            </div>
            <div className="rounded-2xl bg-mist px-4 py-3">
              3. Chat with the owner in Messages to coordinate pickup or delivery.
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
