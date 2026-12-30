import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { formatDateShort, formatIDR } from '../../lib/businessLogic';
import { PageHeader, StatMetric, StatusText } from '../../components/ui';

export function CustomerDashboard() {
  const { profile, orders, reservations } = useApp();
  const myUid = profile?.uid;
  const myOrders = orders.filter((o) => o.customerId === myUid);
  const myReservations = reservations.filter((r) => r.customerId === myUid);
  const totalSpent = myOrders
    .filter((o) => o.status !== 'CANCELLED')
    .reduce((sum, o) => sum + o.totalAmount, 0);

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Welcome back, ${profile?.fullName?.split(' ')[0] ?? 'Guest'}`}
        description="Track your active orders, reservation deposit status, and dining history."
        actions={
          <>
            <Link to="/menu" className="px-4 py-2 rounded-lg bg-[#861319] text-[#F8F0D9] text-xs font-semibold">
              Order Food
            </Link>
            <Link to="/reservation" className="px-4 py-2 rounded-lg border border-[#242424]/20 bg-white text-xs font-semibold">
              Reserve Table
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatMetric label="My Orders" value={String(myOrders.length)} note="Scoped to your account" />
        <StatMetric label="Total Spend" value={formatIDR(totalSpent)} note="Excludes cancelled orders" />
        <StatMetric label="My Reservations" value={String(myReservations.length)} note="Includes pending verification" />
      </div>

      <section className="bg-white rounded-xl border border-[#242424]/10 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#242424]/10 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Recent Orders</h2>
          <Link to="/customer/orders" className="text-xs font-semibold text-[#861319] hover:underline">
            View all
          </Link>
        </div>
        {myOrders.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#5C534A]">No orders yet.</div>
        ) : (
          <div className="divide-y divide-[#242424]/10">
            {myOrders.slice(0, 4).map((ord) => (
              <div key={ord.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-mono font-medium text-[#242424]">{ord.orderNumber}</p>
                  <p className="text-xs text-[#5C534A]">
                    {formatDateShort(ord.createdAt)} · {ord.orderType === 'DINE_IN' ? `Dine-In (${ord.tableNumber ?? '—'})` : 'Takeaway'}
                  </p>
                </div>
                <div className="flex items-center gap-5">
                  <StatusText status={ord.status} />
                  <span className="font-semibold tabular-nums">{formatIDR(ord.totalAmount)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
