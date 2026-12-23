import { Star } from 'lucide-react';

export function StarRating({
  value = 0,
  count,
  size = 'sm',
  interactive = false,
  onChange,
}) {
  const starSize = size === 'lg' ? 'h-6 w-6' : size === 'md' ? 'h-[18px] w-[18px]' : 'h-3.5 w-3.5';

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="inline-flex items-center gap-0.5" aria-label={`Rating ${value} out of 5`}>
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= Math.round(value);
          if (interactive) {
            return (
              <button
                key={star}
                type="button"
                onClick={() => onChange?.(star)}
                className="p-0.5 transition-transform hover:scale-110"
                aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
              >
                <Star
                  className={[
                    starSize,
                    star <= value
                      ? 'fill-harvest-400 text-harvest-500'
                      : 'text-stone-300',
                  ].join(' ')}
                />
              </button>
            );
          }

          return (
            <Star
              key={star}
              className={[
                starSize,
                filled ? 'fill-harvest-400 text-harvest-500' : 'text-stone-300',
              ].join(' ')}
            />
          );
        })}
      </div>
      {count !== undefined ? (
        <span className="text-xs font-medium text-stone-500">
          {Number(value || 0).toFixed(1)} ({count})
        </span>
      ) : null}
    </div>
  );
}
