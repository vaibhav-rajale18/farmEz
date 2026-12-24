import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Globe2,
  Handshake,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Shield,
  ShoppingBasket,
  ShoppingCart,
  Sparkles,
  Sprout,
  Store,
  TrendingUp,
  UserCircle2,
  Wallet,
  X,
} from 'lucide-react';
import { LANGUAGE_LABEL, ROLE_META } from '../../lib/constants.js';
import { useAuthStore } from '../../store/authStore.js';
import { useCartStore } from '../../store/cartStore.js';
import { CartDrawer } from '../marketplace/CartDrawer.jsx';
import { Badge, Button, Modal } from '../ui/index.js';
import { Logo } from './Logo.jsx';

const buildNavItems = (role) => {
  const items = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/marketplace', label: 'Store', icon: Store },
    { to: '/exchange', label: 'Exchange', icon: ShoppingBasket },
  ];

  if (role === 'farmer' || role === 'admin') {
    items.push({ to: '/sell', label: 'Sell Crops', icon: Sprout });
  }

  items.push(
    { to: '/offers', label: 'Offers', icon: Handshake },
    { to: '/orders', label: 'Orders', icon: Package },
    { to: '/mandi', label: 'Mandi Prices', icon: TrendingUp },
    { to: '/finances', label: 'Finances', icon: Wallet },
    { to: '/assistant', label: 'Krishi AI', icon: Sparkles }
  );

  if (role === 'admin') {
    items.push({ to: '/admin', label: 'Admin', icon: Shield });
  }

  items.push({ to: '/profile', label: 'Profile', icon: UserCircle2 });

  return items;
};

export function AppShell() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const itemCount = useCartStore((s) => s.cart.itemCount);
  const fetchCart = useCartStore((s) => s.fetchCart);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const resetLocalCart = useCartStore((s) => s.resetLocal);
  const navigate = useNavigate();

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (user?.id) {
      fetchCart();
    }
  }, [user?.id, fetchCart]);

  const navItems = buildNavItems(user?.role);
  const mobileBottomItems = navItems.slice(0, 5);
  const roleInfo = ROLE_META[user?.role] || ROLE_META.farmer;
  const initials = (user?.name || 'F')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    await logout();
    resetLocalCart();
    setLoggingOut(false);
    setLogoutModalOpen(false);
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen flex bg-stone-50 text-stone-800">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-stone-200 bg-forest-950 text-stone-100">
        <div className="flex h-16 items-center px-5 border-b border-forest-900">
          <Logo light showTagline />
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Primary navigation">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                [
                  'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-forest-800 text-white shadow-sm ring-1 ring-forest-700/80'
                    : 'text-forest-100/75 hover:bg-forest-900 hover:text-white',
                ].join(' ')
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-forest-900">
          <div className="rounded-xl bg-forest-900/90 p-3 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-harvest-500 text-xs font-bold text-white">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
              <p className="truncate text-xs text-forest-200/75 capitalize">
                {user?.location?.district}, {user?.location?.state}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLogoutModalOpen(true)}
            className="mt-2 flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm font-medium text-forest-200/80 transition-colors hover:bg-forest-900 hover:text-white"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileDrawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-stone-950/50 backdrop-blur-sm"
            onClick={() => setMobileDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[85vw] flex flex-col bg-forest-950 text-white shadow-elevated">
            <div className="flex h-16 items-center justify-between px-5 border-b border-forest-900">
              <Logo light />
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-forest-200 hover:bg-forest-900 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
              {navItems.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileDrawerOpen(false)}
                  className={({ isActive }) =>
                    [
                      'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-forest-800 text-white'
                        : 'text-forest-100/80 hover:bg-forest-900 hover:text-white',
                    ].join(' ')
                  }
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>

            <div className="p-4 border-t border-forest-900">
              <button
                type="button"
                onClick={() => {
                  setMobileDrawerOpen(false);
                  setLogoutModalOpen(true);
                }}
                className="flex w-full items-center gap-2.5 rounded-xl bg-forest-900 px-3.5 py-2.5 text-sm font-medium text-white hover:bg-forest-800"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <header className="sticky top-0 z-30 h-16 flex items-center justify-between gap-4 border-b border-stone-200/90 bg-white/90 backdrop-blur-md px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg p-2 text-stone-600 hover:bg-stone-100 hover:text-stone-900"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="lg:hidden">
              <Logo />
            </div>
            <div className="hidden lg:flex items-center gap-2 text-sm text-stone-500">
              <span className="font-medium text-stone-800">
                Welcome back, {user?.name?.split(' ')[0]}
              </span>
              <span aria-hidden="true">•</span>
              <span>
                {user?.location?.district}, {user?.location?.state}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-medium text-stone-700">
              <Globe2 className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
              <span>{LANGUAGE_LABEL[user?.preferredLanguage] || 'English'}</span>
            </div>

            <button
              type="button"
              onClick={openDrawer}
              aria-label="Open shopping cart"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-700 transition-colors hover:border-forest-300 hover:bg-forest-50 hover:text-forest-800"
            >
              <ShoppingCart className="h-[18px] w-[18px]" />
              {itemCount > 0 ? (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-harvest-500 px-1 text-[10px] font-bold text-white shadow-sm">
                  {itemCount > 99 ? '99+' : itemCount}
                </span>
              ) : null}
            </button>

            <div className="hidden sm:block">
              <Badge variant={roleInfo.badgeVariant} dot>
                {roleInfo.label}
              </Badge>
            </div>

            <NavLink
              to="/profile"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-forest-800 text-xs font-bold text-harvest-200 transition-transform hover:scale-105"
              title="Open profile"
            >
              {initials}
            </NavLink>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 pb-24 lg:pb-10 max-w-6xl w-full mx-auto animate-fade-in">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 inset-x-0 z-30 lg:hidden border-t border-stone-200 bg-white/95 backdrop-blur-md pb-safe"
      >
        <div className="flex items-center justify-around px-1 py-1.5">
          {mobileBottomItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                [
                  'flex flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[10px] font-semibold transition-colors min-w-[58px]',
                  isActive
                    ? 'text-forest-800 bg-forest-50'
                    : 'text-stone-500 hover:text-stone-800',
                ].join(' ')
              }
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      <CartDrawer />

      <Modal
        open={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        title="Sign out of FarmEZ?"
        description="Your active session on this device will be revoked."
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setLogoutModalOpen(false)}
              disabled={loggingOut}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleConfirmLogout}
              loading={loggingOut}
              leftIcon={LogOut}
            >
              Sign out
            </Button>
          </>
        }
      >
        <p className="text-sm text-stone-600">
          You can sign back in anytime using your email and password.
        </p>
      </Modal>
    </div>
  );
}
