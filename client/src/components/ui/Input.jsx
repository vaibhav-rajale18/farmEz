import { forwardRef, useId } from 'react';

export const Input = forwardRef(function Input(
  {
    label,
    hint,
    error,
    leftIcon: LeftIcon,
    rightSlot,
    id,
    className = '',
    containerClassName = '',
    required = false,
    ...props
  },
  ref
) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  return (
    <div className={`w-full space-y-1.5 ${containerClassName}`}>
      {label ? (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-stone-700"
        >
          {label}
          {required ? <span className="ml-0.5 text-red-600">*</span> : null}
        </label>
      ) : null}

      <div className="relative flex items-center">
        {LeftIcon ? (
          <LeftIcon
            className="pointer-events-none absolute left-3.5 h-4 w-4 text-stone-400"
            aria-hidden="true"
          />
        ) : null}

        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : hint ? hintId : undefined}
          className={[
            'w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400',
            'transition-colors duration-150 shadow-sm',
            'disabled:bg-stone-100 disabled:text-stone-500 disabled:cursor-not-allowed',
            LeftIcon ? 'pl-10' : '',
            rightSlot ? 'pr-10' : '',
            error
              ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
              : 'border-stone-300 hover:border-stone-400 focus:border-forest-700 focus:ring-2 focus:ring-forest-600/20',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...props}
        />

        {rightSlot ? (
          <div className="absolute right-2.5 flex items-center">{rightSlot}</div>
        ) : null}
      </div>

      {error ? (
        <p id={errorId} className="text-xs font-medium text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-stone-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
});
