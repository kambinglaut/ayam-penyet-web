import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { ToastViewport } from './components/ui';
import { PublicLayout } from './components/PublicLayout';
import { CustomerLayout } from './components/CustomerLayout';
import { AdminLayout } from './components/AdminLayout';
import { AccessGate } from './components/AccessGate';

// Public pages
import { HomePage } from './pages/public/HomePage';
import { MenuPage } from './pages/public/MenuPage';
import { MenuDetailPage } from './pages/public/MenuDetailPage';
import { CartPage } from './pages/public/CartPage';
import { CheckoutPage } from './pages/public/CheckoutPage';
import { ReservationPage } from './pages/public/ReservationPage';
import { AboutPage } from './pages/public/AboutPage';

// Customer pages
import { CustomerDashboard } from './pages/customer/CustomerDashboard';
import { CustomerOrders } from './pages/customer/CustomerOrders';
import { CustomerReservations } from './pages/customer/CustomerReservations';
import { CustomerProfile } from './pages/customer/CustomerProfile';

// Admin pages
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminMenu } from './pages/admin/AdminMenu';
import { AdminOrders } from './pages/admin/AdminOrders';
import { AdminTransactions } from './pages/admin/AdminTransactions';
import { AdminCustomers } from './pages/admin/AdminCustomers';
import { AdminReservations } from './pages/admin/AdminReservations';
import { AdminFloorPlan } from './pages/admin/AdminFloorPlan';
import { AdminInventory } from './pages/admin/AdminInventory';
import { AdminDamagedGoods } from './pages/admin/AdminDamagedGoods';
import { AdminBookkeeping } from './pages/admin/AdminBookkeeping';
import { AdminReports } from './pages/admin/AdminReports';
import { AdminAiAssistant } from './pages/admin/AdminAiAssistant';
import { AdminAiAgent } from './pages/admin/AdminAiAgent';
import { AdminSettings } from './pages/admin/AdminSettings';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Storefront */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/menu" element={<MenuPage />} />
            <Route path="/menu/:id" element={<MenuDetailPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/reservation" element={<ReservationPage />} />
            <Route path="/about" element={<AboutPage />} />
          </Route>

          {/* Customer Portal */}
          <Route
            path="/customer"
            element={
              <AccessGate requiredRole="CUSTOMER">
                <CustomerLayout />
              </AccessGate>
            }
          >
            <Route index element={<Navigate to="/customer/dashboard" replace />} />
            <Route path="dashboard" element={<CustomerDashboard />} />
            <Route path="orders" element={<CustomerOrders />} />
            <Route path="reservations" element={<CustomerReservations />} />
            <Route path="profile" element={<CustomerProfile />} />
          </Route>

          {/* Admin Console */}
          <Route
            path="/admin"
            element={
              <AccessGate requiredRole="ADMIN">
                <AdminLayout />
              </AccessGate>
            }
          >
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="menu" element={<AdminMenu />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="transactions" element={<AdminTransactions />} />
            <Route path="customers" element={<AdminCustomers />} />
            <Route path="reservations" element={<AdminReservations />} />
            <Route path="floor-plan" element={<AdminFloorPlan />} />
            <Route path="inventory" element={<AdminInventory />} />
            <Route path="damaged-goods" element={<AdminDamagedGoods />} />
            <Route path="bookkeeping" element={<AdminBookkeeping />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="ai-assistant" element={<AdminAiAssistant />} />
            <Route path="ai-agent" element={<AdminAiAgent />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastViewport />
      </BrowserRouter>
    </AppProvider>
  );
}
