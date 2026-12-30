import React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { CalendarDays, LayoutDashboard, LogOut, ShoppingBag, UserCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BRAND_LOGO_PATH } from '../lib/seedData';
import { DemoBanner } from './ui';

const CUSTOMER_LINKS = [
  { to: '/customer/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/customer/orders', label: 'My Orders', icon: ShoppingBag },
  { to: '/customer/reservations', label: 'Reservations', icon: CalendarDays },
  { to: '/customer/profile', label: 'Profile', icon: UserCircle },
];

export function CustomerLayout() {
  const { profile, signOutAll, cartCount } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF7EC] text-[#242424]">
      <DemoBanner />
      <header className="bg-white border-b border-[#242424]/10 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <Link to="/" className="flex items-center gap-2.5 font-display text-lg font-bold text-[#861319] whitespace-nowrap shrink-0">
            <img
              src={BRAND_LOGO_PATH}
              alt="Ayam Penyet 88 logo"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded object-cover"
            />
            AYAM PENYET 88
          </Link>

          <nav className="hidden md:flex items-center gap-6" aria-label="Customer navigation">
            <Link to="/menu" className="text-sm font-medium text-[#5C534A] hover:text-[#242424] whitespace-nowrap">
              Order Menu
            </Link>
            <Link to="/reservation" className="text-sm font-medium text-[#5C534A] hover:text-[#242424] whitespace-nowrap">
              Book Table
            </Link>
            <Link to="/cart" className="text-sm font-medium text-[#5C534A] hover:text-[#242424] whitespace-nowrap">
              Cart ({cartCount})
            </Link>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-xs text-[#5C534A] truncate max-w-[160px]">
              {profile?.fullName}
            </span>
            <button
              type="button"
              onClick={signOutAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#242424]/15 text-xs font-medium hover:bg-[#F8F0D9] whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 flex-1 flex flex-col md:flex-row gap-8">
        <aside className="md:w-56 shrink-0">
          <nav className="flex md:flex-col gap-1 overflow-x-auto pb-2 md:pb-0" aria-label="Customer sections">
            {CUSTOMER_LINKS.map((link) => {
              const Icon = link.icon;
              return (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-[#861319] text-[#F8F0D9]'
                        : 'text-[#5C534A] hover:bg-[#F8F0D9] hover:text-[#242424]'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {link.label}
                </NavLink>
              );
            })}
          </nav>
        </aside>
        <main className="flex-1 min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
