import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ImagePlus, Save, Trash2 } from 'lucide-react';
import { apiRequest, buildImageUrl } from '../lib/api.js';
import { categories } from '../lib/catalog.js';
import { useAuth } from '../context/AuthContext.jsx';

const blankForm = {
  title: '',
  description: '',
  category: '',
  pricePerDay: '',
  deposit: '',
  quantity: '1',
  condition: 'Good',
  city: '',
  state: '',
  country: 'India',
  address: '',
  landmark: '',
  availabilityStartDate: '',
  availabilityEndDate: '',
  availabilityStartTime: '09:00',
  availabilityEndTime: '18:00',
  tags: '',
  isFeatured: false
};

export default function AddItemPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(blankForm);
  const [existingImages, setExistingImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [newPreviews, setNewPreviews] = useState([]);
  const [loading, setLoading] = useState(Boolean(isEdit));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) {
      return undefined;
    }

    let mounted = true;

    async function loadItem() {
      setLoading(true);
      try {
        const data = await apiRequest(`/items/${id}`);
        const item = data.item;
        if (!mounted) return;

        setForm({
          title: item.title || '',
          description: item.description || '',
          category: item.category || '',
          pricePerDay: item.pricePerDay || '',
          deposit: item.deposit || '',
          quantity: item.quantity ?? 1,
          condition: item.condition || 'Good',
          city: item.location?.city || '',
          state: item.location?.state || '',
          country: 'India',
          address: item.location?.address || '',
          landmark: item.location?.landmark || '',
          availabilityStartDate: item.availability?.startDate
            ? new Date(item.availability.startDate).toISOString().slice(0, 10)
            : '',
          availabilityEndDate: item.availability?.endDate
            ? new Date(item.availability.endDate).toISOString().slice(0, 10)
            : '',
          availabilityStartTime: item.availability?.startTime || '09:00',
          availabilityEndTime: item.availability?.endTime || '18:00',
          tags: Array.isArray(item.tags) ? item.tags.join(', ') : '',
          isFeatured: Boolean(item.isFeatured)
        });
        setExistingImages(item.images || []);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadItem();

    return () => {
      mounted = false;
    };
  }, [id, isEdit]);

  useEffect(() => {
    const urls = newFiles.map(file => URL.createObjectURL(file));
    setNewPreviews(urls);

    return () => {
      urls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [newFiles]);

  function updateField(field, value) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  function handleImages(event) {
    setNewFiles(Array.from(event.target.files || []));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      const payload = new FormData();
      Object.entries({
        title: form.title,
        description: form.description,
        category: form.category,
        pricePerDay: form.pricePerDay,
        deposit: form.deposit,
        quantity: form.quantity,
        condition: form.condition,
        tags: form.tags,
        isFeatured: String(form.isFeatured),
        location: JSON.stringify({
          city: form.city,
          state: form.state,
          country: form.country,
          address: form.address,
          landmark: form.landmark
        }),
        availability: JSON.stringify({
          startDate: form.availabilityStartDate,
          endDate: form.availabilityEndDate,
          startTime: form.availabilityStartTime,
          endTime: form.availabilityEndTime
        }),
        existingImages: JSON.stringify(existingImages)
      }).forEach(([key, value]) => payload.append(key, value));

      newFiles.forEach(file => {
        payload.append('images', file);
      });

      const data = await apiRequest(isEdit ? `/items/${id}` : '/items', {
        method: isEdit ? 'PATCH' : 'POST',
        body: payload
      });

      navigate(`/items/${data.item._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page-shell">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">
            {isEdit ? 'Edit listing' : 'Add item'}
          </p>
          <h1 className="mt-2 font-display text-4xl text-ink">
            {isEdit ? 'Update your listing' : 'List something you are not using'}
          </h1>
        </div>
        <div className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-500 shadow-soft">
          {user?.name}
        </div>
      </div>

      {loading ? (
        <div className="card-surface h-[28rem] animate-pulse" />
      ) : (
        <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-6">
            <div className="card-surface space-y-5 p-6">
              <h2 className="font-display text-2xl text-ink">Listing details</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Title</span>
                  <input
                    required
                    value={form.title}
                    onChange={event => updateField('title', event.target.value)}
                    className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Description</span>
                  <textarea
                    required
                    rows={5}
                    value={form.description}
                    onChange={event => updateField('description', event.target.value)}
                    className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Category</span>
                  <select
                    required
                    value={form.category}
                    onChange={event => updateField('category', event.target.value)}
                    className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                  >
                    <option value="">Choose one</option>
                    {categories.map(category => (
                      <option key={category.name} value={category.name}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Condition</span>
                  <input
                    value={form.condition}
                    onChange={event => updateField('condition', event.target.value)}
                    className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Price per day</span>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.pricePerDay}
                    onChange={event => updateField('pricePerDay', event.target.value)}
                    className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Deposit</span>
                  <input
                    type="number"
                    min="0"
                    value={form.deposit}
                    onChange={event => updateField('deposit', event.target.value)}
                    className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Available quantity</span>
                  <input
                    type="number"
                    min="1"
                    required
                    value={form.quantity}
                    onChange={event => updateField('quantity', event.target.value)}
                    className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Tags</span>
                  <input
                    value={form.tags}
                    onChange={event => updateField('tags', event.target.value)}
                    placeholder="DIY, weekend, power tool"
                    className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                  />
                </label>
              </div>
            </div>

            <div className="card-surface space-y-5 p-6">
              <h2 className="font-display text-2xl text-ink">Availability</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Start date</span>
                  <input
                    type="date"
                    value={form.availabilityStartDate}
                    onChange={event => updateField('availabilityStartDate', event.target.value)}
                    className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">End date</span>
                  <input
                    type="date"
                    value={form.availabilityEndDate}
                    onChange={event => updateField('availabilityEndDate', event.target.value)}
                    className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Available from</span>
                  <input
                    type="time"
                    value={form.availabilityStartTime}
                    onChange={event => updateField('availabilityStartTime', event.target.value)}
                    className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Available until</span>
                  <input
                    type="time"
                    value={form.availabilityEndTime}
                    onChange={event => updateField('availabilityEndTime', event.target.value)}
                    className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">City</span>
                  <input
                    value={form.city}
                    onChange={event => updateField('city', event.target.value)}
                    className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">State</span>
                  <input
                    value={form.state}
                    onChange={event => updateField('state', event.target.value)}
                    className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Country</span>
                  <input
                    value={form.country}
                    readOnly
                    className="w-full rounded-2xl border border-sand bg-slate-100 px-4 py-3 text-slate-600 outline-none"
                  />
                </label>
                <label className="block sm:col-span-3">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Address</span>
                  <input
                    value={form.address}
                    onChange={event => updateField('address', event.target.value)}
                    className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                  />
                </label>
                <label className="block sm:col-span-3">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Landmark</span>
                  <input
                    value={form.landmark}
                    onChange={event => updateField('landmark', event.target.value)}
                    placeholder="Near Bandra railway station"
                    className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                  />
                </label>
              </div>
            </div>

            {isEdit && existingImages.length ? (
              <div className="card-surface space-y-5 p-6">
                <h2 className="font-display text-2xl text-ink">Current images</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {existingImages.map(image => (
                    <div key={image.publicId || image.url} className="overflow-hidden rounded-3xl border border-sand">
                      <img src={buildImageUrl(image.url)} alt="" className="h-40 w-full object-cover" />
                      <div className="flex items-center justify-between px-4 py-3 text-sm">
                        <span className="text-slate-600">{image.caption || 'Listing image'}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setExistingImages(images => images.filter(current => current.url !== image.url))
                          }
                          className="inline-flex items-center gap-1 font-semibold text-brand-600"
                        >
                          <Trash2 className="h-4 w-4" />
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="space-y-6">
            <div className="card-surface space-y-5 p-6">
              <h2 className="font-display text-2xl text-ink">Photos</h2>
              <label className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-[1.5rem] border-2 border-dashed border-sand bg-mist px-6 py-10 text-center">
                <ImagePlus className="h-8 w-8 text-brand-500" />
                <span className="font-semibold text-ink">Upload images</span>
                <span className="text-sm text-slate-500">PNG, JPG, or WEBP. Up to 8 files.</span>
                <input type="file" multiple accept="image/*" onChange={handleImages} className="hidden" />
              </label>

              {existingImages.length || newPreviews.length ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {existingImages.map(image => (
                    <div key={image.publicId || image.url} className="overflow-hidden rounded-3xl">
                      <img src={buildImageUrl(image.url)} alt="" className="h-36 w-full object-cover" />
                    </div>
                  ))}
                  {newPreviews.map((source, index) => (
                    <div key={`${source}-${index}`} className="overflow-hidden rounded-3xl">
                      <img src={source} alt="" className="h-36 w-full object-cover" />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">Preview your photos here.</p>
              )}
            </div>

            <div className="card-surface space-y-5 p-6">
              <h2 className="font-display text-2xl text-ink">Publishing</h2>
              {user?.role === 'admin' ? (
                <label className="flex items-center justify-between rounded-2xl border border-sand bg-mist px-4 py-3">
                  <span className="text-sm font-semibold text-slate-700">Feature this item</span>
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={event => updateField('isFeatured', event.target.checked)}
                    className="h-4 w-4 accent-brand-500"
                  />
                </label>
              ) : (
                <div className="rounded-2xl border border-dashed border-sand bg-mist px-4 py-3 text-sm text-slate-500">
                  Featured placement is handled by admins after approval.
                </div>
              )}

              <p className="text-sm leading-6 text-slate-500">
                Your listing will be saved as pending until approved, unless auto-approval is enabled in
                the server environment.
              </p>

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
                {saving ? 'Saving...' : isEdit ? 'Update listing' : 'Publish listing'}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
