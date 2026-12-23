import {
  Droplets,
  FlaskConical,
  Leaf,
  ShieldCheck,
  Sprout,
  Wheat,
  Wrench,
  Apple,
  Bean,
  Flame,
  Flower2,
  Carrot,
} from 'lucide-react';

const STYLE_MAP = {
  seeds: { icon: Sprout, bg: 'bg-forest-100', fg: 'text-forest-800', accent: 'from-forest-100 to-emerald-50' },
  fertilizers: { icon: FlaskConical, bg: 'bg-harvest-100', fg: 'text-harvest-800', accent: 'from-harvest-100 to-amber-50' },
  micronutrients: { icon: Droplets, bg: 'bg-sky-100', fg: 'text-sky-800', accent: 'from-sky-100 to-cyan-50' },
  'crop-protection': { icon: ShieldCheck, bg: 'bg-emerald-100', fg: 'text-emerald-800', accent: 'from-emerald-100 to-forest-50' },
  'farm-tools': { icon: Wrench, bg: 'bg-stone-200', fg: 'text-stone-700', accent: 'from-stone-200 to-stone-100' },

  // Produce categories
  grains: { icon: Wheat, bg: 'bg-harvest-100', fg: 'text-harvest-800', accent: 'from-harvest-100 to-stone-50' },
  oilseeds: { icon: Bean, bg: 'bg-amber-100', fg: 'text-amber-800', accent: 'from-amber-100 to-harvest-50' },
  vegetables: { icon: Carrot, bg: 'bg-orange-100', fg: 'text-orange-800', accent: 'from-orange-100 to-amber-50' },
  fruits: { icon: Apple, bg: 'bg-emerald-100', fg: 'text-emerald-800', accent: 'from-emerald-100 to-lime-50' },
  pulses: { icon: Bean, bg: 'bg-stone-200', fg: 'text-stone-800', accent: 'from-stone-200 to-amber-50' },
  cash_crops: { icon: Flower2, bg: 'bg-forest-100', fg: 'text-forest-800', accent: 'from-forest-100 to-stone-50' },
  spices: { icon: Flame, bg: 'bg-red-100', fg: 'text-red-800', accent: 'from-red-100 to-orange-50' },
};

export function CategoryVisual({ slug, label, size = 'md', className = '' }) {
  const style = STYLE_MAP[slug] || {
    icon: Leaf,
    bg: 'bg-forest-50',
    fg: 'text-forest-700',
    accent: 'from-forest-50 to-stone-100',
  };
  const Icon = style.icon;

  const sizeClass =
    size === 'sm'
      ? 'h-14 w-14 rounded-xl'
      : size === 'lg'
        ? 'h-64 sm:h-72 w-full rounded-2xl'
        : 'h-36 w-full rounded-xl';

  const iconClass =
    size === 'sm' ? 'h-6 w-6' : size === 'lg' ? 'h-20 w-20' : 'h-11 w-11';

  return (
    <div
      className={[
        'relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br border border-stone-200/70',
        style.accent,
        style.fg,
        sizeClass,
        className,
      ].join(' ')}
    >
      <div
        className="pointer-events-none absolute -right-6 -bottom-6 h-24 w-24 rounded-full bg-white/40 blur-xl"
        aria-hidden="true"
      />
      <Icon className={`${iconClass} relative z-10 opacity-85`} strokeWidth={1.6} aria-hidden="true" />
      {label && size !== 'sm' ? (
        <span className="relative z-10 mt-2 text-[11px] font-bold uppercase tracking-wider opacity-75">
          {label}
        </span>
      ) : null}
    </div>
  );
}
