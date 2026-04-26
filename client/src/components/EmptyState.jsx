import { Link } from 'react-router-dom';

export function EmptyState({ title, description, actionLabel, actionTo }) {
  return (
    <div className="rounded-[1.75rem] border border-dashed border-sand bg-white/85 p-10 text-center shadow-soft">
      <h3 className="text-2xl font-display text-ink">{title}</h3>
      <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-500">{description}</p>
      {actionLabel && actionTo ? (
        <div className="mt-6">
          <Link to={actionTo} className="inline-flex rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white">
            {actionLabel}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
