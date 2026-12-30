import React, { useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { formatIDR } from '../../lib/businessLogic';
import { PageHeader } from '../../components/ui';

export function AdminCustomers() {
  const { orders, reservations } = useApp();

  const directory = useMemo(() => {
    const map = new Map<
      string,
      { id: string; name: string; phone: string; orderCount: number; resCount: number; spent: number }
    >();
    for (const o of orders) {
      const curr = map.get(o.customerId) ?? {
        id: o.customerId,
        name: o.customerName,
        phone: o.customerPhone,
        orderCount: 0,
        resCount: 0,
        spent: 0,
      };
      curr.orderCount += 1;
      if (o.status !== 'CANCELLED') curr.spent += o.totalAmount;
      map.set(o.customerId, curr);
    }
    for (const r of reservations) {
      const curr = map.get(r.customerId) ?? {
        id: r.customerId,
        name: r.customerName,
        phone: r.customerPhone,
        orderCount: 0,
        resCount: 0,
        spent: 0,
      };
      curr.resCount += 1;
      map.set(r.customerId, curr);
    }
    return Array.from(map.values());
  }, [orders, reservations]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        description="Customer activity aggregated from orders and reservations. PII remains isolated from public reads."
      />

      <div className="bg-white rounded-xl border border-[#242424]/10 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-[#242424]/10 text-xs text-[#5C534A] bg-[#FAF9F6]">
            <tr>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Phone</th>
              <th className="px-4 py-3 font-medium text-right">Orders</th>
              <th className="px-4 py-3 font-medium text-right">Reservations</th>
              <th className="px-4 py-3 font-medium text-right">Total Spend</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#242424]/10">
            {directory.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3 font-medium text-[#242424]">{c.name}</td>
                <td className="px-4 py-3 text-[#5C534A] tabular-nums">{c.phone || '—'}</td>
                <td className="px-4 py-3 text-right tabular-nums">{c.orderCount}</td>
                <td className="px-4 py-3 text-right tabular-nums">{c.resCount}</td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatIDR(c.spent)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
