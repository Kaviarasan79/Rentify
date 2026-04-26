import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="page-shell flex min-h-[70vh] items-center justify-center">
      <div className="card-surface max-w-2xl p-10 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
          404
        </div>
        <h1 className="mt-6 font-display text-4xl text-ink">We could not find that page</h1>
        <p className="mx-auto mt-3 max-w-xl text-slate-500">
          The page you requested might have moved or no longer exists.
        </p>
        <Link
          to="/"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white"
        >
          <Home className="h-4 w-4" />
          Back home
        </Link>
      </div>
    </div>
  );
}
