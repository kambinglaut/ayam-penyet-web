import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import {
  calculateFinancialSummary,
  computeInventoryAlerts,
  formatIDR,
} from '../../lib/businessLogic';
import { PageHeader, StatMetric, StatusText } from '../../components/ui';

export function AdminDashboard() {
  const { orders, reservations, ingredients, bookkeeping, aiApprovals, auditLogs } = useApp();

  const fin = useMemo(() => calculateFinancialSummary(bookkeeping), [bookkeeping]);
  const alerts = useMemo(() => computeInventoryAlerts(ingredients), [ingredients]);
  const pendingApprovals = aiApprovals.filter((a) => a.status === 'PENDING').length;
  const pendingDeposits = reservations.filter((r) => r.depositStatus === 'PENDING_VERIFICATION').length;

  const dailySeries = useMemo(() => {
    const byDate = new Map<string, { date: string; revenue: number; costs: number }>();
    for (const entry of bookkeeping) {
      const curr = byDate.get(entry.date) ?? { date: entry.date.slice(5), revenue: 0, costs: 0 };
      if (entry.entryType === 'REVENUE') curr.revenue += entry.amount;
      else curr.costs += entry.amount;
      byDate.set(entry.date, curr);
    }
    return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [bookkeeping]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Operations Overview"
        description="Real-time summary of orders, inventory conditions, reservations, and traceable profit & loss."
        actions={
          <>
            <Link to="/admin/orders" className="px-4 py-2 rounded-lg bg-[#861319] text-[#F8F0D9] text-xs font-semibold">
              Manage Orders
            </Link>
            <Link to="/admin/ai-agent" className="px-4 py-2 rounded-lg border border-[#242424]/20 bg-white text-xs font-semibold">
              AI Agent ({pendingApprovals} pending)
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatMetric
          highlight
          label="Ledger Revenue"
          value={formatIDR(fin.revenue)}
          note={fin.hasIncompleteOrEstimated ? 'Contains estimated entries' : 'All verified'}
        />
        <StatMetric
          label="Gross Profit"
          value={formatIDR(fin.grossProfit)}
          note="Revenue minus COGS & waste"
        />
        <StatMetric
          label="Net Operating Profit"
          value={formatIDR(fin.netOperatingProfit)}
          note="After operating expenses"
        />
        <StatMetric
          label="Attention Items"
          value={`${alerts.lowStock.length + alerts.expired.length + pendingDeposits}`}
          note={`${alerts.lowStock.length} low stock · ${pendingDeposits} ${pendingDeposits === 1 ? 'deposit' : 'deposits'}`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white rounded-xl border border-[#242424]/10 p-6">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-[#242424]">Revenue vs. Total Costs</h2>
            <span className="text-xs text-[#5C534A]">IDR · Traceable Ledger</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E2D8" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#5C534A' }} />
                <YAxis tick={{ fontSize: 11, fill: '#5C534A' }} width={72} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(val) => formatIDR(Number(val ?? 0))} />
                <Bar dataKey="revenue" name="Revenue" fill="#861319" radius={[4, 4, 0, 0]} />
                <Bar dataKey="costs" name="Costs & Losses" fill="#D9A441" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white rounded-xl border border-[#242424]/10 p-6 flex flex-col">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-[#242424]">Inventory Alerts</h2>
            <Link to="/admin/inventory" className="text-xs font-semibold text-[#861319] hover:underline">
              Open Inventory
            </Link>
          </div>
          <div className="space-y-3 text-sm flex-1">
            {alerts.expired.map((item) => (
              <div key={`exp-${item.id}`} className="flex items-center justify-between py-2 border-b border-[#242424]/10">
                <div>
                  <p className="font-medium text-[#242424]">{item.name}</p>
                  <p className="text-xs text-[#861319]">Past expiry ({item.expiryDate}) — human inspection required</p>
                </div>
                <span className="font-mono text-xs tabular-nums">{item.quantity} {item.unit}</span>
              </div>
            ))}
            {alerts.lowStock
              .filter((item) => !alerts.expired.some((e) => e.id === item.id))
              .slice(0, 4)
              .map((item) => (
              <div key={`low-${item.id}`} className="flex items-center justify-between py-2 border-b border-[#242424]/10 last:border-b-0">
                <div>
                  <p className="font-medium text-[#242424]">{item.name}</p>
                  <p className="text-xs text-[#9A6300]">Low stock (min {item.minThreshold} {item.unit})</p>
                </div>
                <span className="font-mono text-xs tabular-nums">{item.quantity} {item.unit}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-xl border border-[#242424]/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#242424]/10 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs font-semibold text-[#861319] hover:underline">View all</Link>
          </div>
          <div className="divide-y divide-[#242424]/10 text-sm">
            {orders.slice(0, 5).map((o) => (
              <div key={o.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-mono font-medium">{o.orderNumber}</p>
                  <p className="text-xs text-[#5C534A]">{o.customerName} · {o.orderType}</p>
                </div>
                <div className="flex items-center gap-4">
                  <StatusText status={o.status} />
                  <span className="font-semibold tabular-nums">{formatIDR(o.totalAmount)}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white rounded-xl border border-[#242424]/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#242424]/10 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Recent Audit Trail</h2>
            <Link to="/admin/settings" className="text-xs font-semibold text-[#861319] hover:underline">Full log</Link>
          </div>
          <div className="divide-y divide-[#242424]/10 text-sm">
            {auditLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="px-5 py-3">
                <p className="font-medium text-[#242424]">{log.action.replace(/_/g, ' ')}</p>
                <p className="text-xs text-[#5C534A] mt-0.5 line-clamp-1">{log.summary}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
