import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BRAND_LOGO_PATH } from '../lib/seedData';
import { DemoBanner } from './ui';

export function PublicLayout() {
  const { cartCount, activeRole, signOutAll } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors pb-0.5 ${
      isActive
        ? 'text-[#861319] border-b-2 border-[#861319]'
        : 'text-[#5C534A] hover:text-[#242424]'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF7EC] text-[#242424]">
      <DemoBanner />
      {/* 3-Zone Top Bar Contract: [Brand] — [4-5 nav links] — [1 primary action] */}
      <header className="sticky top-0 z-30 bg-[#FBF7EC]/95 backdrop-blur border-b border-[#242424]/10">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <Link
            to="/"
            className="flex items-center gap-2 font-display text-sm sm:text-lg font-bold text-[#861319] whitespace-nowrap shrink-0"
          >
            <img
              src={BRAND_LOGO_PATH}
              alt="Ayam Penyet 88 logo"
              referrerPolicy="no-referrer"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded object-cover"
            />
            AYAM PENYET 88
          </Link>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Main navigation">
            <NavLink to="/menu" className={navClass}>
              Menu
            </NavLink>
            <NavLink to="/reservation" className={navClass}>
              Reservation
            </NavLink>
            <NavLink to="/about" className={navClass}>
              About
            </NavLink>
            <NavLink to="/customer/dashboard" className={navClass}>
              Customer
            </NavLink>
            <NavLink to="/admin/dashboard" className={navClass}>
              Admin
            </NavLink>
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/cart"
              aria-label={`Cart (${cartCount})`}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-lg bg-[#861319] text-[#F8F0D9] text-xs font-semibold hover:bg-[#630c11] transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Cart</span>
              <span className="tabular-nums">({cartCount})</span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden p-2 rounded-lg border border-[#242424]/15 text-[#242424] shrink-0"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav
            className="md:hidden border-t border-[#242424]/10 bg-[#FBF7EC] px-4 py-3 flex flex-col gap-2"
            aria-label="Mobile navigation"
          >
            {[
              { to: '/', label: 'Home' },
              { to: '/menu', label: 'Menu' },
              { to: '/reservation', label: 'Reservation' },
              { to: '/about', label: 'About' },
              { to: '/customer/dashboard', label: 'Customer Portal' },
              { to: '/admin/dashboard', label: 'Admin Console' },
            ].map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                className="py-2 text-sm font-medium text-[#242424] border-b border-[#242424]/5 last:border-b-0"
              >
                {link.label}
              </Link>
            ))}
            {activeRole && (
              <button
                type="button"
                onClick={() => {
                  signOutAll();
                  setMobileOpen(false);
                }}
                className="mt-1 py-2 text-left text-sm font-medium text-[#861319]"
              >
                Sign out
              </button>
            )}
          </nav>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[#242424]/10 bg-[#242424] text-[#F8F0D9] mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-3">
              <img
                src={BRAND_LOGO_PATH}
                alt="Ayam Penyet 88 emblem"
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded object-cover"
              />
              <span className="font-display text-xl font-bold text-[#F8F0D9]">AYAM PENYET 88</span>
            </div>
            <p className="mt-3 text-sm text-[#F8F0D9]/75 max-w-xs leading-relaxed">
              Enak, Murah, Wareg. Serving crispy smashed Indonesian chicken, duck, and stone-ground sambal daily.
            </p>
          </div>
          <div className="text-sm space-y-2">
            <h3 className="font-semibold text-[#D9A441]">Explore</h3>
            <div className="flex flex-col gap-1.5 text-[#F8F0D9]/80">
              <Link to="/menu" className="hover:text-white">Full Menu</Link>
              <Link to="/reservation" className="hover:text-white">Table Reservation</Link>
              <Link to="/about" className="hover:text-white">Our Story</Link>
              <Link to="/customer/dashboard" className="hover:text-white">Customer Portal</Link>
              <Link to="/admin/dashboard" className="hover:text-white">Admin Management</Link>
            </div>
          </div>
          <div className="text-sm space-y-2 text-[#F8F0D9]/80">
            <h3 className="font-semibold text-[#D9A441]">Location & Hours</h3>
            <p>Jl. Jenderal Soedirman No. 88, Purwokerto</p>
            <p>Daily, 10:00 – 22:00 WIB</p>
            <p className="tabular-nums">+62 812-2880-0088</p>
          </div>
        </div>
        <div className="border-t border-[#F8F0D9]/10 py-4 text-center text-xs text-[#F8F0D9]/60">
          © 2026 AYAM PENYET 88 Smart Business Management
        </div>
      </footer>
    </div>
  );
}
