import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { formatDateShort, formatIDR } from '../../lib/businessLogic';
import type { OrderStatus } from '../../types';
import { PageHeader, StatusText } from '../../components/ui';

const ORDER_STATUSES: OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'READY',
  'COMPLETED',
  'CANCELLED',
];

export function AdminOrders() {
  const { orders, updateOrderStatus, verifyOrderPayment } = useApp();
  const [filter, setFilter] = useState<'ALL' | OrderStatus>('ALL');

  const visible = orders.filter((o) => filter === 'ALL' || o.status === filter);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orders Management"
        description="Completing an order deducts linked recipe ingredients and posts a deduplicated revenue entry to the ledger."
      />

      <div className="flex items-center gap-1 p-1 bg-[#F8F0D9] rounded-lg overflow-x-auto w-fit max-w-full">
        {(['ALL', ...ORDER_STATUSES] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setFilter(status)}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap ${
              filter === status ? 'bg-white text-[#861319] shadow-sm' : 'text-[#5C534A]'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-[#242424]/10 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-[#242424]/10 text-xs text-[#5C534A] bg-[#FAF9F6]">
            <tr>
              <th className="px-4 py-3 font-medium">Order</th>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium text-right">Total</th>
              <th className="px-4 py-3 font-medium">Payment</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Sync</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#242424]/10">
            {visible.map((o) => (
              <tr key={o.id} className="hover:bg-[#FAF9F6]">
                <td className="px-4 py-3">
                  <p className="font-mono font-medium whitespace-nowrap">{o.orderNumber}</p>
                  <p className="text-xs text-[#5C534A]">{formatDateShort(o.createdAt)}</p>
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium">{o.customerName}</p>
                  <p className="text-xs text-[#5C534A] tabular-nums">{o.customerPhone}</p>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {o.orderType === 'DINE_IN' ? `Dine-In (${o.tableNumber ?? '—'})` : 'Takeaway'}
                </td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums whitespace-nowrap">
                  {formatIDR(o.totalAmount)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-col gap-1 items-start">
                    <StatusText status={o.paymentStatus} />
                    {o.paymentStatus !== 'VERIFIED' && (
                      <button
                        type="button"
                        onClick={() => verifyOrderPayment(o.id, 'VERIFIED')}
                        className="text-[11px] font-semibold text-[#861319] hover:underline whitespace-nowrap"
                      >
                        Verify payment
                      </button>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <select
                    aria-label={`Update status for ${o.orderNumber}`}
                    value={o.status}
                    onChange={(e) => updateOrderStatus(o.id, e.target.value as OrderStatus)}
                    className="px-2.5 py-1.5 rounded-md border border-[#242424]/20 bg-white text-xs font-medium"
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3 text-xs text-[#5C534A] whitespace-nowrap">
                  {o.deductedInventory ? 'Stock deducted' : 'Pending'} · {o.bookkept ? 'Posted' : 'Unposted'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
