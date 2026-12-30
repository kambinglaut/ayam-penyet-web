import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatIDR } from '../../lib/businessLogic';
import type { Order, OrderType } from '../../types';
import { EmptyState, PageHeader } from '../../components/ui';

export function CheckoutPage() {
  const { cart, menuItems, tables, settings, profile, placeOrder } = useApp();

  const [customerName, setCustomerName] = useState(profile?.fullName ?? '');
  const [customerPhone, setCustomerPhone] = useState(profile?.phone ?? '');
  const [orderType, setOrderType] = useState<OrderType>('DINE_IN');
  const [tableNumber, setTableNumber] = useState(tables.find((t) => t.status === 'available')?.label ?? 'T1');
  const [paymentMethod, setPaymentMethod] = useState<'QRIS' | 'BANK_TRANSFER' | 'CASH' | 'EWALLET'>('QRIS');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  if (confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-14">
        <div className="bg-white rounded-2xl border border-[#242424]/10 p-8 text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-[#1E6B3A] mx-auto" />
          <h1 className="font-display text-3xl font-semibold text-[#242424]">Order Received</h1>
          <p className="text-sm text-[#5C534A]">
            Your order <strong className="font-mono text-[#242424]">{confirmedOrder.orderNumber}</strong> has been created and validated server-side.
          </p>
          <div className="mt-6 text-left bg-[#FBF7EC] rounded-xl border border-[#242424]/10 p-5 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[#5C534A]">Service</span>
              <span className="font-medium">
                {confirmedOrder.orderType === 'DINE_IN' ? `Dine-In (Table ${confirmedOrder.tableNumber})` : 'Takeaway'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5C534A]">Payment Method</span>
              <span className="font-medium">{confirmedOrder.paymentMethod.replace(/_/g, ' ')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5C534A]">Order Status</span>
              <span className="font-semibold text-[#9A6300]">{confirmedOrder.status}</span>
            </div>
            <div className="pt-2 border-t border-[#242424]/10 flex justify-between font-semibold text-base">
              <span>Validated Total</span>
              <span className="tabular-nums">{formatIDR(confirmedOrder.totalAmount)}</span>
            </div>
          </div>
          <div className="pt-4 flex flex-wrap justify-center gap-3">
            <Link to="/customer/orders" className="px-5 py-2.5 rounded-lg bg-[#861319] text-[#F8F0D9] text-sm font-semibold">
              Track Order
            </Link>
            <Link to="/menu" className="px-5 py-2.5 rounded-lg border border-[#242424]/20 text-sm font-semibold">
              Order More
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const lineItems = cart
    .map((ci) => {
      const item = menuItems.find((m) => m.id === ci.menuItemId);
      return item ? { ...ci, item, lineTotal: item.price * ci.quantity } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  if (lineItems.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-14">
        <EmptyState
          title="Nothing to check out"
          description="Add menu items to your cart first before proceeding to checkout."
          action={
            <Link to="/menu" className="px-5 py-2.5 rounded-lg bg-[#861319] text-[#F8F0D9] text-sm font-semibold">
              Explore Menu
            </Link>
          }
        />
      </div>
    );
  }

  const subtotal = lineItems.reduce((sum, x) => sum + x.lineTotal, 0);
  const tax = Math.round(subtotal * settings.taxRate);
  const total = subtotal + tax;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!customerName.trim() || !customerPhone.trim()) {
      setErrorMsg('Please enter your name and phone number.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await placeOrder({
        customerName,
        customerPhone,
        orderType,
        tableNumber,
        paymentMethod,
        notes,
      });
      setConfirmedOrder(created);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <PageHeader
        title="Checkout"
        description="Complete your order details. Final pricing is strictly validated on our server before the order number is issued."
      />

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-white rounded-xl border border-[#242424]/10 p-6 space-y-5">
          {errorMsg && (
            <div className="p-3.5 rounded-lg bg-[#861319]/10 border border-[#861319]/30 text-sm text-[#861319]">
              {errorMsg}
            </div>
          )}

          <div>
            <p className="text-sm font-semibold text-[#242424] mb-2">Order Type</p>
            <div className="grid grid-cols-2 gap-3">
              {(['DINE_IN', 'TAKEAWAY'] as OrderType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setOrderType(type)}
                  className={`py-2.5 px-4 rounded-lg border text-sm font-semibold transition-colors ${
                    orderType === type
                      ? 'bg-[#861319] text-[#F8F0D9] border-[#861319]'
                      : 'bg-white text-[#242424] border-[#242424]/20 hover:bg-[#F8F0D9]'
                  }`}
                >
                  {type === 'DINE_IN' ? 'Dine-In' : 'Takeaway'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block text-sm">
              <span className="font-medium text-[#242424]">Full Name</span>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Raka Pratama"
                className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-[#242424]/20 bg-white text-sm"
              />
            </label>
            <label className="block text-sm">
              <span className="font-medium text-[#242424]">Phone Number</span>
              <input
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="0812xxxxxxxx"
                className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-[#242424]/20 bg-white text-sm"
              />
            </label>
          </div>

          {orderType === 'DINE_IN' && (
            <label className="block text-sm">
              <span className="font-medium text-[#242424]">Table Number</span>
              <select
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-[#242424]/20 bg-white text-sm"
              >
                {tables.map((t) => (
                  <option key={t.id} value={t.label}>
                    Table {t.label} — {t.zone} ({t.capacity} seats, {t.status})
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="block text-sm">
            <span className="font-medium text-[#242424]">Payment Method</span>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as typeof paymentMethod)}
              className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-[#242424]/20 bg-white text-sm"
            >
              <option value="QRIS">QRIS (Manual verification)</option>
              <option value="BANK_TRANSFER">Bank Transfer (Manual verification)</option>
              <option value="EWALLET">E-Wallet (GoPay / OVO / DANA)</option>
              <option value="CASH">Cash at Cashier Counter</option>
            </select>
          </label>

          <label className="block text-sm">
            <span className="font-medium text-[#242424]">Kitchen Notes (optional)</span>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Sambal level, no cucumber, separate sauce..."
              className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-[#242424]/20 bg-white text-sm"
            />
          </label>
        </div>

        <aside className="lg:col-span-5 bg-white rounded-xl border border-[#242424]/10 p-6 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#242424]">Items ({lineItems.length})</h2>
          <div className="divide-y divide-[#242424]/10 text-sm">
            {lineItems.map(({ item, quantity, lineTotal }) => (
              <div key={item.id} className="py-2.5 flex justify-between gap-3">
                <span>
                  {quantity}× {item.name}
                </span>
                <span className="tabular-nums font-medium shrink-0">{formatIDR(lineTotal)}</span>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t border-[#242424]/10 space-y-1.5 text-sm">
            <div className="flex justify-between text-[#5C534A]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatIDR(subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#5C534A]">
              <span>Tax ({Math.round(settings.taxRate * 100)}%)</span>
              <span className="tabular-nums">{formatIDR(tax)}</span>
            </div>
            <div className="pt-2 flex justify-between text-base font-semibold text-[#242424]">
              <span>Total</span>
              <span className="tabular-nums">{formatIDR(total)}</span>
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-lg bg-[#861319] text-[#F8F0D9] text-sm font-semibold hover:bg-[#630c11] disabled:opacity-60"
          >
            {submitting ? 'Validating & Placing Order...' : 'Place Order'}
          </button>
          <p className="text-xs text-[#5C534A] leading-relaxed">
            Non-cash payments remain marked as pending verification until manually reviewed by restaurant staff.
          </p>
        </aside>
      </form>
    </div>
  );
}
