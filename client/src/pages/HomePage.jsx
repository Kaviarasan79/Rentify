import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronRight, MapPin, Search, Sparkles } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { categories, heroStats } from '../lib/catalog.js';
import { ItemCard } from '../components/ItemCard.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { useAuth } from '../context/AuthContext.jsx';

function updateCollections(items, itemId, updater) {
  return items.map(entry => (String(entry._id) === String(itemId) ? updater(entry) : entry));
}

export default function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [featured, setFeatured] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;

    async function loadHome() {
      setLoading(true);
      setError('');
      try {
        const featuredData = await apiRequest('/items/featured');
        if (!active) return;
        setFeatured(featuredData.items || []);

        if (user) {
          try {
            const recommendedData = await apiRequest('/items/recommendations');
            if (active) {
              setRecommended(recommendedData.items || []);
            }
          } catch {
            if (active) {
              setRecommended([]);
            }
          }
        } else {
          setRecommended([]);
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

    loadHome();

    return () => {
      active = false;
    };
  }, [user]);

  async function toggleFavorite(item) {
    if (!user) {
      navigate('/login');
      return;
    }

    const action = item.isFavorite ? 'delete' : 'patch';
    await apiRequest(`/items/${item._id}/favorite`, {
      method: action === 'delete' ? 'DELETE' : 'PATCH'
    });

    setFeatured(items =>
      updateCollections(items, item._id, current => ({ ...current, isFavorite: !current.isFavorite }))
    );
    setRecommended(items =>
      updateCollections(items, item._id, current => ({ ...current, isFavorite: !current.isFavorite }))
    );
  }

  function submitSearch(event) {
    event.preventDefault();
    navigate(`/browse?q=${encodeURIComponent(query)}`);
  }

  return (
    <div className="pb-16">
      <section className="page-shell">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div className="space-y-8">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white px-4 py-2 text-sm font-semibold text-brand-700 shadow-soft">
              <Sparkles className="h-4 w-4" />
              Sharing economy for household items
            </span>
            <div className="space-y-5">
              <h1 className="max-w-3xl font-display text-5xl leading-none text-ink sm:text-6xl lg:text-7xl">
                Rent what you own.
                <span className="block text-brand-500">Borrow what you need.</span>
              </h1>
              <p className="max-w-2xl text-lg leading-8 text-slate-600">
                Rentify helps neighbors unlock the value in tools, electronics, kitchen gear, furniture,
                and more. Reduce waste, save money, and make your home work harder for you.
              </p>
            </div>

            <form
              onSubmit={submitSearch}
              className="glass-surface flex flex-col gap-3 rounded-[1.75rem] p-3 sm:flex-row"
            >
              <div className="flex flex-1 items-center gap-3 rounded-2xl bg-white px-4 py-3">
                <Search className="h-5 w-5 text-slate-400" />
                <input
                  value={query}
                  onChange={event => setQuery(event.target.value)}
                  placeholder="Search drills, projectors, mixers, desks..."
                  className="w-full bg-transparent text-sm outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-ink px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-900"
              >
                Explore listings
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="grid gap-4 sm:grid-cols-3">
              {heroStats.map(stat => (
                <div key={stat.label} className="card-surface p-5">
                  <div className="font-display text-3xl text-ink">{stat.value}</div>
                  <div className="mt-1 text-sm text-slate-500">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative">
            <div className="absolute -left-6 top-10 h-36 w-36 rounded-full bg-brand-200/70 blur-3xl" />
            <div className="absolute -right-6 bottom-8 h-36 w-36 rounded-full bg-cyan-200/60 blur-3xl" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/70 bg-ink p-6 text-white shadow-lift">
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-3xl bg-white/10 p-4">
                  <div className="text-xs uppercase tracking-[0.25em] text-white/70">Today</div>
                  <div className="mt-2 font-display text-4xl">24</div>
                  <div className="mt-2 text-sm text-white/70">items available near you</div>
                </div>
                <div className="rounded-3xl bg-brand-500 p-4 text-white">
                  <div className="text-xs uppercase tracking-[0.25em] text-white/80">Featured</div>
                  <div className="mt-2 font-display text-4xl">4.8</div>
                  <div className="mt-2 text-sm text-white/80">average renter satisfaction</div>
                </div>
                <div className="col-span-2 rounded-3xl bg-white/10 p-4">
                  <div className="flex items-center gap-2 text-sm text-white/70">
                    <MapPin className="h-4 w-4" />
                    Nearby item highlights
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl bg-white/10 p-4">
                      <div className="font-semibold">Tool shed essentials</div>
                      <div className="text-sm text-white/70">Drills, saws, and ladders</div>
                    </div>
                    <div className="rounded-2xl bg-white/10 p-4">
                      <div className="font-semibold">Kitchen helpers</div>
                      <div className="text-sm text-white/70">Mixers, espresso, and appliances</div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-5 rounded-3xl bg-white/10 p-4">
                <div className="flex items-center justify-between text-sm text-white/80">
                  <span>Smart matching</span>
                  <span>AI-assisted recommendations</span>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15">
                  <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-brand-400 to-cyan-300" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="page-shell">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">
              Categories
            </p>
            <h2 className="mt-2 font-display text-3xl text-ink">Everything you need, on demand</h2>
          </div>
          <Link to="/browse" className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
            View all
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {categories.map(category => {
            const Icon = category.icon;
            return (
              <Link
                key={category.name}
                to={`/browse?category=${encodeURIComponent(category.name)}`}
                className="card-surface flex items-center gap-4 p-4 transition hover:-translate-y-1"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-mist text-ink">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-semibold text-ink">{category.name}</div>
                  <div className="text-xs text-slate-500">Browse now</div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="page-shell space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">Featured</p>
            <h2 className="mt-2 font-display text-3xl text-ink">Best items from the neighborhood</h2>
          </div>
          {user ? (
            <Link to="/dashboard" className="rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white">
              Open dashboard
            </Link>
          ) : (
            <Link to="/register" className="rounded-full bg-brand-500 px-5 py-3 text-sm font-semibold text-white">
              Start renting
            </Link>
          )}
        </div>

        {error ? (
          <EmptyState
            title="We could not load the homepage"
            description={error}
            actionLabel="Try again"
            actionTo="/"
          />
        ) : null}

        {loading ? (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="card-surface h-[22rem] animate-pulse bg-white/80" />
            ))}
          </div>
        ) : featured.length ? (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {featured.map(item => (
              <ItemCard key={item._id} item={item} onToggleFavorite={toggleFavorite} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No featured listings yet"
            description="Once listings are approved or seeded, they will appear here."
            actionLabel="Browse all listings"
            actionTo="/browse"
          />
        )}
      </section>

      {user && recommended.length ? (
        <section className="page-shell space-y-6">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">For you</p>
            <h2 className="mt-2 font-display text-3xl text-ink">Recommended based on your activity</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {recommended.map(item => (
              <ItemCard key={item._id} item={item} onToggleFavorite={toggleFavorite} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
