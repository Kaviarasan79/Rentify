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

function loadRazorpayCheckout() {
  if (window.Razorpay) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = resolve;
    script.onerror = () => reject(new Error('Could not load Razorpay checkout'));
    document.body.appendChild(script);
  });
}

export default function BookingPage() {
  const { itemId } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');
  const [pickupMethod, setPickupMethod] = useState('pickup');
  const [quantity, setQuantity] = useState(1);
  const [promoCode, setPromoCode] = useState('');
  const [deliveryFee, setDeliveryFee] = useState(0);
  const [pickupPincode, setPickupPincode] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState({
    name: '',
    phone: '+91 ',
    address: '',
    pincode: '',
    city: '',
    state: ''
  });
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
          tomorrow.setMinutes(0, 0, 0);
          tomorrow.setHours(9);
          dayAfter.setMinutes(0, 0, 0);
          dayAfter.setHours(18);
          setStartDate(tomorrow.toISOString().slice(0, 16));
          setEndDate(dayAfter.toISOString().slice(0, 16));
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

  useEffect(() => {
    if (pickupMethod !== 'delivery' || !/^\d{6}$/.test(pickupPincode) || !/^\d{6}$/.test(deliveryAddress.pincode)) {
      setDeliveryFee(0);
      return undefined;
    }

    let active = true;
    apiRequest(
      `/bookings/delivery/quote?pickupPincode=${pickupPincode}&deliveryPincode=${deliveryAddress.pincode}&quantity=${quantity}&weightKg=2`
    )
      .then(data => {
        if (active) setDeliveryFee(data.serviceable ? data.fee : 0);
      })
      .catch(() => {
        if (active) setDeliveryFee(0);
      });

    return () => {
      active = false;
    };
  }, [pickupMethod, pickupPincode, deliveryAddress.pincode, quantity]);

  const days = calculateDays(startDate, endDate);
  const subtotal = Number(((item?.pricePerDay || 0) * days * quantity).toFixed(2));
  const promoRates = { RENT10: 0.10, SAVE15: 0.15, WELCOME20: 0.20 };
  const promoRate = promoRates[promoCode.trim().toUpperCase()] || 0;
  const discount = Number((subtotal * promoRate).toFixed(2));
  const discountedSubtotal = Number((subtotal - discount).toFixed(2));
  const platformFee = Number(((discountedSubtotal * 8) / 100).toFixed(2));
  const total = Number((discountedSubtotal + (pickupMethod === 'delivery' ? deliveryFee : 0)).toFixed(2));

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
          quantity,
          promoCode,
          notes,
          pickupMethod,
          paymentProvider: 'mock',
          pickupAddress: pickupMethod === 'delivery'
            ? {
                name: item.owner?.name || '',
                phone: item.owner?.contact?.phone || '',
                address: item.location?.address || '',
                pincode: pickupPincode,
                city: item.location?.city || '',
                state: item.location?.state || ''
              }
            : {},
          deliveryAddress: pickupMethod === 'delivery' ? deliveryAddress : {}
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
      } else if (payment.provider === 'razorpay') {
        await loadRazorpayCheckout();
        const checkout = new window.Razorpay({
          key: payment.keyId,
          amount: payment.amount,
          currency: payment.currency.toUpperCase(),
          name: 'Rentify',
          description: `Rental booking for ${item.title}`,
          order_id: payment.orderId,
          prefill: {
            name: deliveryAddress.name,
            contact: deliveryAddress.phone
          },
          theme: { color: '#1f2937' },
          handler: async response => {
            setSaving(true);
            setError('');
            try {
              const confirmed = await apiRequest('/payments/confirm', {
                method: 'POST',
                body: {
                  bookingId: bookingResponse.booking._id,
                  provider: 'razorpay',
                  ...response
                }
              });
              setPaymentResult(confirmed);
              setTimeout(() => navigate('/dashboard'), 1800);
            } catch (err) {
              setError(err.message);
            } finally {
              setSaving(false);
            }
          },
          modal: {
            ondismiss: () => setError('Payment was not completed. You can try booking again.')
          }
        });
        checkout.on('payment.failed', response => {
          setError(response.error?.description || 'Razorpay payment failed. Please try again.');
        });
        checkout.open();
      } else {
        throw new Error('Unsupported payment provider');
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
      ['Promo discount', promoCode.trim() ? (discount ? `-${formatCurrency(discount)}` : 'Invalid code') : formatCurrency(0)],
      ['Delivery fee', formatCurrency(pickupMethod === 'delivery' ? deliveryFee : 0)],
      ['Platform fee', formatCurrency(platformFee)],
      ['Total', formatCurrency(total)]
    ],
    [days, subtotal, discount, promoCode, deliveryFee, pickupMethod, platformFee, total]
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
                  type="datetime-local"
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
                  type="datetime-local"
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
              <span className="mb-2 block text-sm font-semibold text-slate-700">Quantity</span>
              <input
                type="number"
                min="1"
                max={item.quantity || 1}
                required
                value={quantity}
                onChange={event =>
                  setQuantity(
                    Math.min(item.quantity || 1, Math.max(1, Number(event.target.value || 1)))
                  )
                }
                className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Promo code</span>
              <input
                value={promoCode}
                onChange={event => setPromoCode(event.target.value.toUpperCase())}
                placeholder="RENT10, SAVE15, WELCOME20"
                className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
              />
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

          {pickupMethod === 'delivery' ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Owner pickup PIN code</span>
                <input
                  value={pickupPincode}
                  onChange={event => setPickupPincode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="400050"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Delivery PIN code</span>
                <input
                  value={deliveryAddress.pincode}
                  onChange={event =>
                    setDeliveryAddress(current => ({
                      ...current,
                      pincode: event.target.value.replace(/\D/g, '').slice(0, 6)
                    }))
                  }
                  placeholder="411001"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Delivery address</span>
                <textarea
                  rows={3}
                  value={deliveryAddress.address}
                  onChange={event =>
                    setDeliveryAddress(current => ({ ...current, address: event.target.value }))
                  }
                  placeholder="House/building, street, area"
                  required
                  className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Recipient name</span>
                <input
                  value={deliveryAddress.name}
                  onChange={event => setDeliveryAddress(current => ({ ...current, name: event.target.value }))}
                  required
                  className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Recipient mobile</span>
                <input
                  value={deliveryAddress.phone}
                  onChange={event => setDeliveryAddress(current => ({ ...current, phone: event.target.value }))}
                  placeholder="+91 98765 43210"
                  required
                  className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">City</span>
                <input
                  value={deliveryAddress.city}
                  onChange={event => setDeliveryAddress(current => ({ ...current, city: event.target.value }))}
                  required
                  className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">State</span>
                <input
                  value={deliveryAddress.state}
                  onChange={event => setDeliveryAddress(current => ({ ...current, state: event.target.value }))}
                  required
                  className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                />
              </label>
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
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

          {paymentResult?.booking?.paymentStatus === 'paid' ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              Booking confirmed and payment captured successfully.
              {paymentResult.booking.shipment?.awb ? (
                <div className="mt-2 font-semibold">
                  Delivery AWB: {paymentResult.booking.shipment.awb}
                  {paymentResult.booking.shipment.trackingUrl ? (
                    <> · <a className="underline" href={paymentResult.booking.shipment.trackingUrl} target="_blank" rel="noreferrer">Track delivery</a></>
                  ) : null}
                </div>
              ) : null}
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
