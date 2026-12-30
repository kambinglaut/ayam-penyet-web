import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { formatDateShort, formatIDR } from '../../lib/businessLogic';
import { EmptyState, Modal, PageHeader, StatusText } from '../../components/ui';
import type { Order } from '../../types';

export function CustomerOrders() {
  const { profile, orders } = useApp();
  const [selected, setSelected] = useState<Order | null>(null);
  const myOrders = orders.filter((o) => o.customerId === profile?.uid);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Orders"
        description="Track real-time status and review full transaction receipts for your own orders."
        actions={
          <Link to="/menu" className="px-4 py-2 rounded-lg bg-[#861319] text-[#F8F0D9] text-xs font-semibold">
            New Order
          </Link>
        }
      />

      {myOrders.length === 0 ? (
        <EmptyState
          title="No purchase history yet"
          description="Place a dine-in or takeaway order to see tracking details and receipts here."
          action={
            <Link to="/menu" className="px-4 py-2 rounded-lg bg-[#861319] text-[#F8F0D9] text-xs font-semibold">
              Browse Menu
            </Link>
          }
        />
      ) : (
        <div className="bg-white rounded-xl border border-[#242424]/10 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-[#242424]/10 text-xs text-[#5C534A] bg-[#FAF9F6]">
              <tr>
                <th className="px-4 py-3 font-medium">Order No.</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Payment</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Total</th>
                <th className="px-4 py-3 font-medium text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#242424]/10">
              {myOrders.map((o) => (
                <tr key={o.id} className="hover:bg-[#FBF7EC]/60">
                  <td className="px-4 py-3 font-mono font-medium whitespace-nowrap">{o.orderNumber}</td>
                  <td className="px-4 py-3 text-[#5C534A] whitespace-nowrap">{formatDateShort(o.createdAt)}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {o.orderType === 'DINE_IN' ? `Dine-In (${o.tableNumber ?? '—'})` : 'Takeaway'}
                  </td>
                  <td className="px-4 py-3"><StatusText status={o.paymentStatus} /></td>
                  <td className="px-4 py-3"><StatusText status={o.status} /></td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums whitespace-nowrap">{formatIDR(o.totalAmount)}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setSelected(o)}
                      className="text-xs font-semibold text-[#861319] hover:underline"
                    >
                      Receipt
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected ? `Receipt ${selected.orderNumber}` : 'Receipt'}>
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="flex justify-between text-[#5C534A]">
              <span>Order Status</span>
              <StatusText status={selected.status} />
            </div>
            <div className="flex justify-between text-[#5C534A]">
              <span>Payment Status</span>
              <StatusText status={selected.paymentStatus} />
            </div>
            <div className="border-t border-[#242424]/10 pt-3 space-y-2">
              {selected.items.length === 0 ? (
                <p className="text-xs text-[#5C534A]">Line items synced on Firestore order subcollection.</p>
              ) : (
                selected.items.map((line) => (
                  <div key={line.id} className="flex justify-between">
                    <span>{line.quantity}× {line.name}</span>
                    <span className="tabular-nums">{formatIDR(line.lineTotal)}</span>
                  </div>
                ))
              )}
            </div>
            <div className="border-t border-[#242424]/10 pt-3 space-y-1">
              <div className="flex justify-between text-[#5C534A]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatIDR(selected.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#5C534A]">
                <span>Tax</span>
                <span className="tabular-nums">{formatIDR(selected.taxAmount)}</span>
              </div>
              <div className="flex justify-between font-semibold text-base pt-1">
                <span>Total</span>
                <span className="tabular-nums">{formatIDR(selected.totalAmount)}</span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
