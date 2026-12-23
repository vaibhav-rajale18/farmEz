import { Sprout } from 'lucide-react';

export function Logo({ light = false, showTagline = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={[
          'flex h-9 w-9 items-center justify-center rounded-xl shadow-sm',
          light
            ? 'bg-harvest-400/20 text-harvest-300 ring-1 ring-harvest-300/30'
            : 'bg-forest-800 text-harvest-300',
        ].join(' ')}
      >
        <Sprout className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="leading-none">
        <div
          className={[
            'text-lg font-extrabold tracking-tight',
            light ? 'text-white' : 'text-forest-900',
          ].join(' ')}
        >
          Farm<span className={light ? 'text-harvest-300' : 'text-harvest-600'}>EZ</span>
        </div>
        {showTagline ? (
          <div
            className={[
              'mt-0.5 text-[10px] font-semibold uppercase tracking-widest',
              light ? 'text-forest-200/80' : 'text-stone-500',
            ].join(' ')}
          >
            AgriTech Platform
          </div>
        ) : null}
      </div>
    </div>
  );
}
