import React from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatIDR } from '../../lib/businessLogic';
import { EmptyState, PageHeader } from '../../components/ui';

export function CartPage() {
  const { cart, menuItems, updateCartQty, removeFromCart, clearCart, settings } = useApp();

  const detailedItems = cart
    .map((ci) => {
      const item = menuItems.find((m) => m.id === ci.menuItemId);
      return item ? { ...ci, item, lineTotal: item.price * ci.quantity } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = detailedItems.reduce((sum, x) => sum + x.lineTotal, 0);
  const tax = Math.round(subtotal * settings.taxRate);
  const total = subtotal + tax;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <PageHeader
        title="Your Cart"
        description="Review items and quantities before checkout. Final prices are re-validated server-side."
        actions={
          detailedItems.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="px-3.5 py-2 rounded-lg border border-[#242424]/15 text-xs font-medium text-[#5C534A] hover:text-[#861319]"
            >
              Clear cart
            </button>
          )
        }
      />

      {detailedItems.length === 0 ? (
        <EmptyState
          title="Your cart is empty"
          description="Browse our signature Ayam Penyet, crispy duck, sides, and fresh drinks to start an order."
          action={
            <Link to="/menu" className="inline-block px-5 py-2.5 rounded-lg bg-[#861319] text-[#F8F0D9] text-sm font-semibold">
              Browse Menu
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 bg-white rounded-xl border border-[#242424]/10 divide-y divide-[#242424]/10">
            {detailedItems.map(({ item, quantity, lineTotal }) => (
              <div key={item.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0">
                  <Link to={`/menu/${item.id}`} className="font-semibold text-[#242424] hover:text-[#861319]">
                    {item.name}
                  </Link>
                  <p className="text-xs text-[#5C534A] mt-0.5 tabular-nums">
                    {formatIDR(item.price)} each · {item.spiceLevel} spice
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <div className="flex items-center gap-2 border border-[#242424]/15 rounded-lg p-1">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.id, quantity - 1)}
                      aria-label={`Decrease quantity for ${item.name}`}
                      className="p-1 rounded hover:bg-[#F8F0D9]"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-7 text-center text-sm font-semibold tabular-nums">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.id, quantity + 1)}
                      aria-label={`Increase quantity for ${item.name}`}
                      className="p-1 rounded hover:bg-[#F8F0D9]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <span className="w-24 text-right text-sm font-semibold tabular-nums text-[#242424]">
                    {formatIDR(lineTotal)}
                  </span>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.id)}
                    aria-label={`Remove ${item.name} from cart`}
                    className="p-1.5 text-[#5C534A] hover:text-[#861319]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="lg:col-span-4 bg-white rounded-xl border border-[#242424]/10 p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#242424]">Order Summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-[#5C534A]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatIDR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#5C534A]">
                <span>Restaurant Tax ({Math.round(settings.taxRate * 100)}%)</span>
                <span className="tabular-nums">{formatIDR(tax)}</span>
              </div>
              <div className="pt-3 border-t border-[#242424]/10 flex justify-between text-base font-semibold text-[#242424]">
                <span>Total</span>
                <span className="tabular-nums">{formatIDR(total)}</span>
              </div>
            </div>
            <Link
              to="/checkout"
              className="block w-full py-3 rounded-lg bg-[#861319] text-[#F8F0D9] text-sm font-semibold text-center hover:bg-[#630c11] transition-colors"
            >
              Proceed to Checkout
            </Link>
            <Link
              to="/menu"
              className="block w-full py-2 text-xs font-medium text-center text-[#5C534A] hover:text-[#242424]"
            >
              Continue browsing
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
