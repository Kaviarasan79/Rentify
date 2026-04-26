import { useEffect, useState } from 'react';
import { Camera, Mail, MapPin, Phone, Save, UserRound } from 'lucide-react';
import { apiRequest, buildImageUrl } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatCurrency, formatLocation, formatRating } from '../lib/format.js';
import { RatingStars } from '../components/RatingStars.jsx';
import { EmptyState } from '../components/EmptyState.jsx';

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const [profile, setProfile] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '',
    bio: '',
    avatar: '',
    phone: '',
    whatsapp: '',
    city: '',
    state: '',
    country: '',
    address: '',
    lat: '',
    lng: ''
  });

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setLoading(true);
      try {
        const [meData, userData, reviewData] = await Promise.all([
          apiRequest('/auth/me'),
          apiRequest(`/users/${user?._id}`),
          apiRequest(`/reviews/user/${user?._id}`)
        ]);

        if (!active) return;
        const current = meData.user;
        setProfile({ ...current, ...userData.user, stats: userData.stats });
        setReviews(reviewData.reviews || []);
        setForm({
          name: current.name || '',
          bio: current.bio || '',
          avatar: current.avatar || '',
          phone: current.contact?.phone || '',
          whatsapp: current.contact?.whatsapp || '',
          city: current.location?.city || '',
          state: current.location?.state || '',
          country: current.location?.country || '',
          address: current.location?.address || '',
          lat: current.location?.lat ?? '',
          lng: current.location?.lng ?? ''
        });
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

    if (user?._id) {
      loadProfile();
    }

    return () => {
      active = false;
    };
  }, [user?._id]);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      const updated = await updateProfile({
        name: form.name,
        bio: form.bio,
        avatar: form.avatar,
        contact: {
          phone: form.phone,
          whatsapp: form.whatsapp
        },
        location: {
          city: form.city,
          state: form.state,
          country: form.country,
          address: form.address,
          lat: form.lat,
          lng: form.lng
        }
      });
      setProfile(current => ({ ...current, ...updated }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="page-shell">
        <div className="card-surface h-[28rem] animate-pulse" />
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="page-shell">
        <EmptyState title="Profile unavailable" description={error} actionLabel="Back home" actionTo="/" />
      </div>
    );
  }

  return (
    <div className="page-shell space-y-8">
      <section className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="card-surface p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">Profile</p>
              <h1 className="mt-2 font-display text-4xl text-ink">{profile?.name}</h1>
            </div>
            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-[1.5rem] bg-brand-100 text-2xl font-bold text-brand-700">
              {profile?.avatar ? (
                <img src={buildImageUrl(profile.avatar)} alt={profile.name} className="h-full w-full object-cover" />
              ) : (
                profile?.name?.[0] || 'R'
              )}
            </div>
          </div>

          <div className="mt-6 grid gap-3 text-sm text-slate-600">
            <div className="flex items-center justify-between rounded-2xl bg-mist px-4 py-3">
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Location
              </span>
              <span className="font-semibold text-ink">{formatLocation(profile?.location)}</span>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-mist px-4 py-3">
              <span className="inline-flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Email
              </span>
              <span className="font-semibold text-ink">{profile?.email}</span>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-mist px-4 py-3">
              <span className="inline-flex items-center gap-2">
                <Phone className="h-4 w-4" />
                Contact
              </span>
              <span className="font-semibold text-ink">{profile?.contact?.phone || 'Not set'}</span>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-mist px-4 py-3">
              <span>Rating</span>
              <span className="font-semibold text-ink">
                {formatRating(profile?.ratingAverage, profile?.ratingCount)}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-mist px-4 py-3">
              <span>Wallet</span>
              <span className="font-semibold text-ink">{formatCurrency(profile?.walletBalance || 0)}</span>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-sand bg-mist px-4 py-4 text-sm text-slate-600">
            {profile?.bio || 'Add a short bio so renters and owners know what you are about.'}
          </div>
        </div>

        <form onSubmit={submit} className="card-surface space-y-5 p-6">
          <h2 className="font-display text-3xl text-ink">Edit profile</h2>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-700">Name</span>
            <div className="flex items-center gap-3 rounded-2xl border border-sand bg-mist px-4 py-3">
              <UserRound className="h-5 w-5 text-slate-400" />
              <input
                value={form.name}
                onChange={event => setForm(prev => ({ ...prev, name: event.target.value }))}
                className="w-full bg-transparent outline-none"
              />
            </div>
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-700">Bio</span>
            <textarea
              rows={4}
              value={form.bio}
              onChange={event => setForm(prev => ({ ...prev, bio: event.target.value }))}
              className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-700">Avatar URL</span>
            <div className="flex items-center gap-3 rounded-2xl border border-sand bg-mist px-4 py-3">
              <Camera className="h-5 w-5 text-slate-400" />
              <input
                value={form.avatar}
                onChange={event => setForm(prev => ({ ...prev, avatar: event.target.value }))}
                placeholder="https://..."
                className="w-full bg-transparent outline-none"
              />
            </div>
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Phone</span>
              <input
                value={form.phone}
                onChange={event => setForm(prev => ({ ...prev, phone: event.target.value }))}
                className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">WhatsApp</span>
              <input
                value={form.whatsapp}
                onChange={event => setForm(prev => ({ ...prev, whatsapp: event.target.value }))}
                className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">City</span>
              <input
                value={form.city}
                onChange={event => setForm(prev => ({ ...prev, city: event.target.value }))}
                className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">State</span>
              <input
                value={form.state}
                onChange={event => setForm(prev => ({ ...prev, state: event.target.value }))}
                className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Country</span>
              <input
                value={form.country}
                onChange={event => setForm(prev => ({ ...prev, country: event.target.value }))}
                className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Address</span>
              <input
                value={form.address}
                onChange={event => setForm(prev => ({ ...prev, address: event.target.value }))}
                className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Latitude</span>
              <input
                value={form.lat}
                onChange={event => setForm(prev => ({ ...prev, lat: event.target.value }))}
                className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Longitude</span>
              <input
                value={form.lng}
                onChange={event => setForm(prev => ({ ...prev, lng: event.target.value }))}
                className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
              />
            </label>
          </div>

          {error ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-ink px-5 py-4 text-sm font-semibold text-white transition hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save profile'}
          </button>
        </form>
      </section>

      <section className="space-y-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">Reviews</p>
          <h2 className="mt-2 font-display text-3xl text-ink">Your profile feedback</h2>
        </div>
        {reviews.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {reviews.map(review => (
              <div key={review._id} className="card-surface p-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="font-semibold text-ink">{review.reviewer?.name || 'Reviewer'}</div>
                  <RatingStars value={review.rating} />
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-600">{review.comment}</p>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No reviews yet"
            description="When completed rentals are reviewed, the feedback will show up here."
          />
        )}
      </section>
    </div>
  );
}
