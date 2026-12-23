const VARIANTS = {
  primary: 'bg-forest-100 text-forest-800 border-forest-200',
  success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  warning: 'bg-harvest-100 text-harvest-800 border-harvest-200',
  danger: 'bg-red-50 text-red-700 border-red-200',
  info: 'bg-sky-50 text-sky-800 border-sky-200',
  neutral: 'bg-stone-100 text-stone-700 border-stone-200',
};

const DOT_COLORS = {
  primary: 'bg-forest-600',
  success: 'bg-emerald-500',
  warning: 'bg-harvest-500',
  danger: 'bg-red-500',
  info: 'bg-sky-500',
  neutral: 'bg-stone-400',
};

export function Badge({
  children,
  variant = 'neutral',
  dot = false,
  className = '',
}) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
        VARIANTS[variant] || VARIANTS.neutral,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {dot ? (
        <span
          className={`h-1.5 w-1.5 rounded-full ${DOT_COLORS[variant] || DOT_COLORS.neutral}`}
          aria-hidden="true"
        />
      ) : null}
      {children}
    </span>
  );
}
