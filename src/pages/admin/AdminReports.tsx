import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  buildBookkeepingCsv,
  calculateFinancialSummary,
  formatIDR,
} from '../../lib/businessLogic';
import { PageHeader, StatMetric } from '../../components/ui';

export function AdminReports() {
  const { bookkeeping } = useApp();
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const summary = useMemo(() => calculateFinancialSummary(bookkeeping), [bookkeeping]);

  const series = useMemo(() => {
    const map = new Map<string, { bucket: string; revenue: number; expenses: number }>();
    for (const e of bookkeeping) {
      const bucket = period === 'monthly' ? e.date.slice(0, 7) : period === 'weekly' ? `W-${e.date.slice(5, 7)}-${Math.ceil(Number(e.date.slice(8, 10)) / 7)}` : e.date.slice(5);
      const curr = map.get(bucket) ?? { bucket, revenue: 0, expenses: 0 };
      if (e.entryType === 'REVENUE') curr.revenue += e.amount;
      else curr.expenses += e.amount;
      map.set(bucket, curr);
    }
    return Array.from(map.values()).sort((a, b) => a.bucket.localeCompare(b.bucket));
  }, [bookkeeping, period]);

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of bookkeeping) {
      if (e.entryType === 'REVENUE') continue;
      map.set(e.category, (map.get(e.category) ?? 0) + e.amount);
    }
    return Array.from(map.entries()).map(([category, amount]) => ({ category, amount }));
  }, [bookkeeping]);

  const exportReport = () => {
    const csv = buildBookkeepingCsv(bookkeeping);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ayam-penyet-88-pnl-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Reports & P&L"
        description="Structured profit and loss statements distinguishing verified figures from estimates."
        actions={
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#F8F0D9] rounded-lg">
              {(['daily', 'weekly', 'monthly'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize ${
                    period === p ? 'bg-white text-[#861319] shadow-sm' : 'text-[#5C534A]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={exportReport}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#861319] text-[#F8F0D9] text-xs font-semibold"
            >
              <Download className="w-4 h-4" />
              Export
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatMetric label="Gross Revenue" value={formatIDR(summary.revenue)} />
        <StatMetric label="Ingredient COGS" value={formatIDR(summary.cogsPurchases)} />
        <StatMetric label="Waste Losses" value={formatIDR(summary.wasteLosses)} />
        <StatMetric highlight label="Net Operating Profit" value={formatIDR(summary.netOperatingProfit)} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-xl border border-[#242424]/10 p-6">
          <h2 className="font-display text-lg font-semibold mb-4">Revenue vs. Expenses ({period})</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E2D8" />
                <XAxis dataKey="bucket" tick={{ fontSize: 12, fill: '#5C534A' }} />
                <YAxis width={72} tick={{ fontSize: 11, fill: '#5C534A' }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(val) => formatIDR(Number(val ?? 0))} />
                <Area type="monotone" dataKey="revenue" stroke="#861319" fill="#861319" fillOpacity={0.14} name="Revenue" />
                <Area type="monotone" dataKey="expenses" stroke="#D9A441" fill="#D9A441" fillOpacity={0.18} name="Expenses & Waste" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white rounded-xl border border-[#242424]/10 p-6">
          <h2 className="font-display text-lg font-semibold mb-4">Cost Breakdown by Category</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byCategory} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E2D8" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#5C534A' }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <YAxis type="category" dataKey="category" width={120} tick={{ fontSize: 11, fill: '#242424' }} />
                <Tooltip formatter={(val) => formatIDR(Number(val ?? 0))} />
                <Bar dataKey="amount" fill="#861319" radius={[0, 4, 4, 0]} name="Cost (IDR)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
