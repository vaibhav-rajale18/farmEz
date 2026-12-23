import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-forest-800 text-white hover:bg-forest-900 active:bg-forest-950 shadow-sm border border-transparent',
  secondary:
    'bg-forest-50 text-forest-800 hover:bg-forest-100 active:bg-forest-200 border border-forest-200/80',
  accent:
    'bg-harvest-500 text-white hover:bg-harvest-600 active:bg-harvest-700 shadow-sm border border-transparent',
  outline:
    'bg-white text-stone-800 hover:bg-stone-100 active:bg-stone-200/70 border border-stone-300',
  ghost:
    'bg-transparent text-stone-700 hover:bg-stone-100 active:bg-stone-200/70 border border-transparent',
  danger:
    'bg-red-700 text-white hover:bg-red-800 active:bg-red-900 shadow-sm border border-transparent',
};

const SIZES = {
  sm: 'h-9 px-3.5 text-sm rounded-lg gap-1.5',
  md: 'h-11 px-4 text-sm rounded-xl gap-2',
  lg: 'h-12 px-6 text-base rounded-xl gap-2',
};

export const Button = forwardRef(function Button(
  {
    children,
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    fullWidth = false,
    leftIcon: LeftIcon,
    rightIcon: RightIcon,
    type = 'button',
    className = '',
    ...props
  },
  ref
) {
  const isDisabled = disabled || loading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      className={[
        'inline-flex items-center justify-center font-semibold transition-all duration-150 select-none',
        'disabled:opacity-55 disabled:cursor-not-allowed',
        VARIANTS[variant] || VARIANTS.primary,
        SIZES[size] || SIZES.md,
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      ) : LeftIcon ? (
        <LeftIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : null}
      <span>{children}</span>
      {!loading && RightIcon ? (
        <RightIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : null}
    </button>
  );
});
