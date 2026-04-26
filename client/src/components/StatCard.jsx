export function StatCard({ label, value, helper, tone = 'default' }) {
  const classes =
    tone === 'accent'
      ? 'bg-ink text-white'
      : tone === 'warm'
        ? 'bg-brand-500 text-white'
        : 'bg-white text-ink';

  return (
    <div className={`rounded-[1.5rem] border border-white/70 p-5 shadow-soft ${classes}`}>
      <div className="text-sm font-medium opacity-80">{label}</div>
      <div className="mt-2 text-3xl font-display">{value}</div>
      {helper ? <div className="mt-2 text-sm opacity-80">{helper}</div> : null}
    </div>
  );
}
