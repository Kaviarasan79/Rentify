import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Filter, LocateFixed, Search } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { categories } from '../lib/catalog.js';
import { ItemCard } from '../components/ItemCard.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const initialFilters = {
  q: '',
  category: '',
  city: '',
  minPrice: '',
  maxPrice: '',
  lat: '',
  lng: '',
  radius: '30'
};

function buildQuery(filters) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== '' && value != null) {
      params.set(key, value);
    }
  });
  return params.toString();
}

function toggleItemFavorite(items, itemId) {
  return items.map(item =>
    String(item._id) === String(itemId) ? { ...item, isFavorite: !item.isFavorite } : item
  );
}

export default function BrowsePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const seededFilters = useMemo(
    () => ({
      ...initialFilters,
      q: searchParams.get('q') || '',
      category: searchParams.get('category') || '',
      city: searchParams.get('city') || '',
      minPrice: searchParams.get('minPrice') || '',
      maxPrice: searchParams.get('maxPrice') || '',
      lat: searchParams.get('lat') || '',
      lng: searchParams.get('lng') || '',
      radius: searchParams.get('radius') || '30'
    }),
    [searchParams]
  );
  const [filters, setFilters] = useState(seededFilters);
  const [appliedFilters, setAppliedFilters] = useState(seededFilters);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [total, setTotal] = useState(0);

  useEffect(() => {
    setFilters(seededFilters);
    setAppliedFilters(seededFilters);
  }, [seededFilters]);

  useEffect(() => {
    let active = true;

    async function loadItems() {
      setLoading(true);
      setError('');
      try {
        const query = buildQuery(appliedFilters);
        const data = await apiRequest(`/items${query ? `?${query}` : ''}`);
        if (!active) {
          return;
        }

        setItems(data.items || []);
        setTotal(data.total || 0);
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

    loadItems();

    return () => {
      active = false;
    };
  }, [appliedFilters]);

  async function handleFavorite(item) {
    if (!user) {
      navigate('/login');
      return;
    }

    await apiRequest(`/items/${item._id}/favorite`, {
      method: item.isFavorite ? 'DELETE' : 'PATCH'
    });

    setItems(current => toggleItemFavorite(current, item._id));
  }

  function submitFilters(event) {
    event.preventDefault();
    setAppliedFilters(filters);
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setError('Geolocation is not available in this browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      position => {
        const next = {
          ...filters,
          lat: position.coords.latitude.toFixed(6),
          lng: position.coords.longitude.toFixed(6),
          radius: '20'
        };
        setFilters(next);
        setAppliedFilters(next);
      },
      () => {
        setError('We could not access your location.');
      }
    );
  }

  const activeCategory = useMemo(() => filters.category || 'All', [filters.category]);

  return (
    <div className="page-shell space-y-8">
      <section className="grid gap-6 lg:grid-cols-[0.78fr_1.22fr]">
        <aside className="card-surface space-y-6 p-6">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">Browse</p>
            <h1 className="mt-2 font-display text-3xl text-ink">Find items near you</h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Search by keyword, category, price, or location to discover rental-ready household items.
            </p>
          </div>

          <form onSubmit={submitFilters} className="space-y-4">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Search</span>
              <div className="flex items-center gap-3 rounded-2xl border border-sand bg-mist px-4 py-3">
                <Search className="h-5 w-5 text-slate-400" />
                <input
                  value={filters.q}
                  onChange={event => setFilters(prev => ({ ...prev, q: event.target.value }))}
                  placeholder="Drill, projector, table..."
                  className="w-full bg-transparent outline-none"
                />
              </div>
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Category</span>
              <select
                value={filters.category}
                onChange={event => setFilters(prev => ({ ...prev, category: event.target.value }))}
                className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
              >
                <option value="">All</option>
                {categories.map(category => (
                  <option key={category.name} value={category.name}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Min price</span>
                <input
                  type="number"
                  value={filters.minPrice}
                  onChange={event => setFilters(prev => ({ ...prev, minPrice: event.target.value }))}
                  className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Max price</span>
                <input
                  type="number"
                  value={filters.maxPrice}
                  onChange={event => setFilters(prev => ({ ...prev, maxPrice: event.target.value }))}
                  className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">City</span>
              <input
                value={filters.city}
                onChange={event => setFilters(prev => ({ ...prev, city: event.target.value }))}
                placeholder="San Francisco"
                className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Latitude</span>
                <input
                  value={filters.lat}
                  onChange={event => setFilters(prev => ({ ...prev, lat: event.target.value }))}
                  placeholder="37.77"
                  className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Longitude</span>
                <input
                  value={filters.lng}
                  onChange={event => setFilters(prev => ({ ...prev, lng: event.target.value }))}
                  placeholder="-122.42"
                  className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Radius km</span>
                <input
                  type="number"
                  value={filters.radius}
                  onChange={event => setFilters(prev => ({ ...prev, radius: event.target.value }))}
                  className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                />
              </label>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="submit"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white"
              >
                <Filter className="h-4 w-4" />
                Apply filters
              </button>
              <button
                type="button"
                onClick={useCurrentLocation}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-sand bg-white px-5 py-3 text-sm font-semibold text-slate-700"
              >
                <LocateFixed className="h-4 w-4" />
                Use my location
              </button>
            </div>
          </form>

          <div className="rounded-2xl bg-mist p-4 text-sm text-slate-600">
            Active category: <span className="font-semibold text-ink">{activeCategory}</span>
          </div>
        </aside>

        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">
                Results
              </p>
              <h2 className="mt-2 font-display text-3xl text-ink">
                {total} items available right now
              </h2>
            </div>
          </div>

          {error ? (
            <EmptyState title="Search failed" description={error} actionLabel="Back home" actionTo="/" />
          ) : null}

          {loading ? (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-2">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="card-surface h-[22rem] animate-pulse bg-white/80" />
              ))}
            </div>
          ) : items.length ? (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-2">
              {items.map(item => (
                <ItemCard key={item._id} item={item} onToggleFavorite={handleFavorite} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No items matched your filters"
              description="Try widening your price range, searching a different category, or removing location filters."
              actionLabel="Reset with home"
              actionTo="/"
            />
          )}
        </div>
      </section>
    </div>
  );
}
