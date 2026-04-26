import { Star } from 'lucide-react';

export function RatingStars({ value = 0, size = 16 }) {
  const rating = Math.max(0, Math.min(5, Number(value || 0)));

  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: 5 }).map((_, index) => {
        const filled = index < Math.round(rating);
        return (
          <Star
            key={index}
            size={size}
            className={filled ? 'fill-brand-500 text-brand-500' : 'text-slate-300'}
          />
        );
      })}
    </div>
  );
}
