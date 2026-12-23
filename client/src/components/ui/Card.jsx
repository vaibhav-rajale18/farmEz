export function Card({ children, className = '', hover = false, ...props }) {
  return (
    <div
      className={[
        'rounded-2xl border border-stone-200/90 bg-white shadow-card',
        hover ? 'transition-shadow duration-200 hover:shadow-soft' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }) {
  return (
    <div className={`px-6 pt-6 pb-3 flex items-start justify-between gap-4 ${className}`}>
      {children}
    </div>
  );
}

export function CardTitle({ children, className = '' }) {
  return (
    <h3 className={`text-base font-bold text-stone-900 tracking-tight ${className}`}>
      {children}
    </h3>
  );
}

export function CardDescription({ children, className = '' }) {
  return <p className={`text-sm text-stone-500 mt-0.5 ${className}`}>{children}</p>;
}

export function CardContent({ children, className = '' }) {
  return <div className={`px-6 py-4 ${className}`}>{children}</div>;
}

export function CardFooter({ children, className = '' }) {
  return (
    <div
      className={`px-6 py-4 border-t border-stone-100 bg-stone-50/60 rounded-b-2xl flex items-center justify-end gap-3 ${className}`}
    >
      {children}
    </div>
  );
}
