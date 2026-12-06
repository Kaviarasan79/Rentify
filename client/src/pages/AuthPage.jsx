import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Mail, Lock, UserRound, MapPin } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthPage({ mode = 'login' }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    city: '',
    state: '',
    country: 'India',
    landmark: '',
    phone: '+91 '
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isLogin = mode === 'login';
  const redirectTo = location.state?.from || '/dashboard';

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (isLogin) {
        await login(form.email, form.password);
      } else {
        await register({
          name: form.name,
          email: form.email,
          password: form.password,
          location: {
            city: form.city,
            state: form.state,
            country: form.country,
            landmark: form.landmark
          },
          contact: {
            phone: form.phone
          }
        });
      }

      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-shell flex min-h-[calc(100vh-4rem)] items-center justify-center">
      <div className="grid w-full max-w-6xl gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="relative overflow-hidden rounded-[2rem] bg-ink p-8 text-white shadow-lift">
          <div className="absolute -left-8 top-16 h-40 w-40 rounded-full bg-brand-500/30 blur-3xl" />
          <div className="absolute bottom-0 right-0 h-56 w-56 rounded-full bg-cyan-400/20 blur-3xl" />
          <div className="relative space-y-6">
            <span className="inline-flex rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold">
              Rentify community
            </span>
            <h1 className="font-display text-5xl leading-none">
              {isLogin ? 'Welcome back.' : 'Create your borrowing profile.'}
            </h1>
            <p className="max-w-md text-base leading-7 text-white/75">
              A smarter rental marketplace for the things you already own. Secure bookings, trusted
              profiles, and shared value in one place.
            </p>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                ['Verified', 'JWT auth'],
                ['Fast', 'Simple booking flow'],
                ['Friendly', 'Chat + reviews']
              ].map(([label, value]) => (
                <div key={label} className="rounded-3xl bg-white/10 p-4">
                  <div className="text-xs uppercase tracking-[0.25em] text-white/55">{label}</div>
                  <div className="mt-2 font-semibold">{value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card-surface p-8">
          <div className="mb-6 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">
                {isLogin ? 'Sign in' : 'Join Rentify'}
              </p>
              <h2 className="mt-2 font-display text-3xl text-ink">
                {isLogin ? 'Log into your account' : 'Register a new account'}
              </h2>
            </div>
            <Link
              to={isLogin ? '/register' : '/login'}
              className="rounded-full border border-sand px-4 py-2 text-sm font-semibold text-slate-600"
            >
              {isLogin ? 'Register' : 'Login'}
            </Link>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin ? (
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Full name</span>
                <div className="flex items-center gap-3 rounded-2xl border border-sand bg-mist px-4 py-3">
                  <UserRound className="h-5 w-5 text-slate-400" />
                  <input
                    required
                    value={form.name}
                    onChange={event => setForm(prev => ({ ...prev, name: event.target.value }))}
                    placeholder="Your name"
                    className="w-full bg-transparent outline-none"
                  />
                </div>
              </label>
            ) : null}

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Email</span>
              <div className="flex items-center gap-3 rounded-2xl border border-sand bg-mist px-4 py-3">
                <Mail className="h-5 w-5 text-slate-400" />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={event => setForm(prev => ({ ...prev, email: event.target.value }))}
                  placeholder="you@example.com"
                  className="w-full bg-transparent outline-none"
                />
              </div>
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Password</span>
              <div className="flex items-center gap-3 rounded-2xl border border-sand bg-mist px-4 py-3">
                <Lock className="h-5 w-5 text-slate-400" />
                <input
                  type="password"
                  required
                  value={form.password}
                  onChange={event => setForm(prev => ({ ...prev, password: event.target.value }))}
                  placeholder="••••••••"
                  className="w-full bg-transparent outline-none"
                />
              </div>
            </label>

            {!isLogin ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">City</span>
                  <div className="flex items-center gap-3 rounded-2xl border border-sand bg-mist px-4 py-3">
                    <MapPin className="h-5 w-5 text-slate-400" />
                    <input
                      value={form.city}
                      onChange={event => setForm(prev => ({ ...prev, city: event.target.value }))}
                      placeholder="Mumbai"
                      className="w-full bg-transparent outline-none"
                    />
                  </div>
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">State</span>
                  <input
                    value={form.state}
                    onChange={event => setForm(prev => ({ ...prev, state: event.target.value }))}
                    placeholder="Maharashtra"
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
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Phone</span>
                  <input
                    value={form.phone}
                    onChange={event => setForm(prev => ({ ...prev, phone: event.target.value }))}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Landmark</span>
                  <input
                    value={form.landmark}
                    onChange={event => setForm(prev => ({ ...prev, landmark: event.target.value }))}
                    placeholder="Near Bandra railway station"
                    className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
                  />
                </label>
              </div>
            ) : null}

            {error ? (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-ink px-5 py-4 text-sm font-semibold text-white transition hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Please wait...' : isLogin ? 'Log in' : 'Create account'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            {isLogin ? "Don't have an account?" : 'Already have an account?'}{' '}
            <Link
              to={isLogin ? '/register' : '/login'}
              className="font-semibold text-ink underline decoration-brand-300 underline-offset-4"
            >
              {isLogin ? 'Register now' : 'Log in'}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
