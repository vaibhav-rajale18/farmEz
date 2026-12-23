import { Leaf, ShieldCheck, Globe2 } from 'lucide-react';
import { Logo } from './Logo.jsx';

const HIGHLIGHTS = [
  {
    icon: Leaf,
    title: 'Built for Rural & Urban Flows',
    text: 'Role-tailored workspaces for farmers, buyers, and platform administrators.',
  },
  {
    icon: ShieldCheck,
    title: 'Hardened Security by Default',
    text: 'Rotating HTTP-only refresh sessions, strict Zod validation, and RBAC.',
  },
  {
    icon: Globe2,
    title: 'Multilingual Ready',
    text: 'Native preferences for English, मराठी (Marathi), and हिन्दी (Hindi).',
  },
];

export function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-stone-50">
      {/* Left earthy brand panel */}
      <div className="hidden lg:flex lg:col-span-5 relative flex-col justify-between overflow-hidden bg-forest-900 p-10 text-white">
        <div
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-forest-700/40 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-harvest-500/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10">
          <Logo light showTagline />
        </div>

        <div className="relative z-10 space-y-8 my-auto py-12">
          <div className="space-y-4">
            <span className="inline-flex items-center rounded-full border border-harvest-300/30 bg-harvest-400/15 px-3 py-1 text-xs font-semibold text-harvest-200">
              Direct Farm-to-Market Foundation
            </span>
            <h1 className="text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-white">
              Empowering smarter harvests and transparent trade.
            </h1>
            <p className="text-forest-100/85 text-sm leading-relaxed max-w-md">
              FarmEZ brings farm profiles, regional trade access, and multilingual
              intelligence into one fast, reliable platform.
            </p>
          </div>

          <div className="space-y-4 pt-2">
            {HIGHLIGHTS.map(({ icon: Icon, title: itemTitle, text }) => (
              <div key={itemTitle} className="flex items-start gap-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest-800/90 text-harvest-300 ring-1 ring-forest-700">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-white">{itemTitle}</h2>
                  <p className="text-xs text-forest-200/80 mt-0.5 leading-relaxed">
                    {text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-forest-800 pt-5 text-xs text-forest-200/70">
          <span>FarmEZ Pure MERN Foundation</span>
          <span>EN • मर • हि</span>
        </div>
      </div>

      {/* Right form panel */}
      <div className="lg:col-span-7 flex flex-col justify-center items-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md lg:max-w-lg animate-fade-in">
          <div className="mb-8 flex justify-center lg:hidden">
            <Logo showTagline />
          </div>

          <div className="mb-6">
            <h2 className="text-2xl font-extrabold tracking-tight text-stone-900">
              {title}
            </h2>
            {subtitle ? (
              <p className="mt-1.5 text-sm text-stone-500">{subtitle}</p>
            ) : null}
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 shadow-soft">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
