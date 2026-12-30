import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Bot,
  CalendarDays,
  CreditCard,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingCart,
  Sparkles,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BRAND_LOGO_PATH } from '../lib/seedData';
import { DemoBanner } from './ui';

const ADMIN_NAV_GROUPS = [
  {
    heading: 'Operations',
    items: [
      { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/admin/menu', label: 'Menu', icon: UtensilsCrossed },
      { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
      { to: '/admin/transactions', label: 'Transactions', icon: CreditCard },
      { to: '/admin/customers', label: 'Customers', icon: Users },
    ],
  },
  {
    heading: 'Dining Room',
    items: [
      { to: '/admin/reservations', label: 'Reservations', icon: CalendarDays },
      { to: '/admin/floor-plan', label: 'Floor Plan', icon: LayoutGrid },
    ],
  },
  {
    heading: 'Inventory & Finance',
    items: [
      { to: '/admin/inventory', label: 'Inventory', icon: Package },
      { to: '/admin/damaged-goods', label: 'Damaged Goods', icon: AlertTriangle },
      { to: '/admin/bookkeeping', label: 'Bookkeeping', icon: BookOpen },
      { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
    ],
  },
  {
    heading: 'Intelligence & System',
    items: [
      { to: '/admin/ai-assistant', label: 'AI Assistant', icon: Sparkles },
      { to: '/admin/ai-agent', label: 'AI Agent', icon: Bot },
      { to: '/admin/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export function AdminLayout() {
  const { profile, isDemoMode, signOutAll, aiApprovals } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const pendingApprovals = aiApprovals.filter((a) => a.status === 'PENDING').length;

  const currentLabel =
    ADMIN_NAV_GROUPS.flatMap((g) => g.items).find((item) => location.pathname.startsWith(item.to))
      ?.label ?? 'Admin';

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#242424] text-[#F8F0D9]">
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#F8F0D9]/10">
        <Link to="/" className="flex items-center gap-2.5 min-w-0">
          <img
            src={BRAND_LOGO_PATH}
            alt="Ayam Penyet 88 logo"
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded object-cover shrink-0"
          />
          <span className="font-display text-base font-bold truncate">AP 88 Admin</span>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1 text-[#F8F0D9]/70 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Admin navigation">
        {ADMIN_NAV_GROUPS.map((group) => (
          <div key={group.heading}>
            <p className="px-3 mb-1.5 text-[11px] font-medium text-[#D9A441]/90">
              {group.heading}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#861319] text-[#F8F0D9]'
                          : 'text-[#F8F0D9]/75 hover:bg-[#F8F0D9]/10 hover:text-white'
                      }`
                    }
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.to === '/admin/ai-agent' && pendingApprovals > 0 && (
                      <span className="text-[11px] font-mono tabular-nums text-[#D9A441]">
                        {pendingApprovals}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-[#F8F0D9]/10 space-y-2 text-xs">
        <div className="truncate text-[#F8F0D9]/90 font-medium">{profile?.fullName ?? 'Admin'}</div>
        <div className="truncate text-[#F8F0D9]/60">{isDemoMode ? 'Demo Preview Mode' : profile?.email}</div>
        <div className="pt-2 flex items-center justify-between gap-2">
          <Link to="/" className="text-[#D9A441] hover:underline whitespace-nowrap">
            Storefront
          </Link>
          <button
            type="button"
            onClick={signOutAll}
            className="inline-flex items-center gap-1 text-[#F8F0D9]/75 hover:text-white whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAF9F6] text-[#242424]">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="w-64 h-full">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Close navigation backdrop"
            className="flex-1 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <DemoBanner />
        <header className="h-16 bg-white border-b border-[#242424]/10 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin sidebar"
              className="lg:hidden p-2 rounded-md border border-[#242424]/15"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm text-[#5C534A] whitespace-nowrap truncate">
              Admin Console / <strong className="text-[#242424] font-semibold">{currentLabel}</strong>
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/customer/dashboard"
              className="hidden sm:inline text-xs font-medium text-[#5C534A] hover:text-[#242424] whitespace-nowrap"
            >
              Customer View
            </Link>
            <Link
              to="/menu"
              className="px-3 py-1.5 rounded-md border border-[#242424]/15 text-xs font-medium text-[#242424] hover:bg-[#F8F0D9] whitespace-nowrap"
            >
              View Menu
            </Link>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
