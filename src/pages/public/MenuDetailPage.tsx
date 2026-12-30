import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Minus, Plus, ShoppingBag } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatIDR } from '../../lib/businessLogic';
import { DishArtwork } from '../../components/DishArtwork';
import { EmptyState } from '../../components/ui';

export function MenuDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { menuItems, categories, addToCart } = useApp();
  const [qty, setQty] = useState(1);

  const item = menuItems.find((m) => m.id === id);
  if (!item) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <EmptyState
          title="Dish not found"
          description="The requested menu item does not exist or may have been removed."
          action={
            <Link to="/menu" className="px-4 py-2 rounded-lg bg-[#861319] text-[#F8F0D9] text-xs font-semibold">
              Back to menu
            </Link>
          }
        />
      </div>
    );
  }

  const categoryName = categories.find((c) => c.id === item.categoryId)?.name ?? 'Menu';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <Link to="/menu" className="inline-flex items-center gap-2 text-sm font-medium text-[#5C534A] hover:text-[#242424]">
        <ArrowLeft className="w-4 h-4" />
        Back to menu
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-[#242424]/10 bg-white">
          <DishArtwork item={item} aspectClass="aspect-[4/3]" />
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#242424]/10 p-6 sm:p-8 space-y-5">
          <div>
            <p className="text-xs text-[#5C534A]">
              {categoryName} · {item.spiceLevel} spice · Prep ~{item.prepMinutes} min
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold text-[#242424]">{item.name}</h1>
            <p className="mt-3 text-2xl font-semibold tabular-nums text-[#861319]">
              {formatIDR(item.price)}
            </p>
          </div>

          <p className="text-sm text-[#5C534A] leading-relaxed">{item.description}</p>

          <div className="pt-4 border-t border-[#242424]/10 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#242424]">Quantity</span>
              <div className="flex items-center gap-3 border border-[#242424]/15 rounded-lg p-1">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-1.5 rounded hover:bg-[#F8F0D9]"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center text-sm font-semibold tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(99, q + 1))}
                  aria-label="Increase quantity"
                  className="p-1.5 rounded hover:bg-[#F8F0D9]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-[#5C534A]">Estimated subtotal</span>
              <span className="font-semibold tabular-nums text-[#242424]">{formatIDR(item.price * qty)}</span>
            </div>

            <button
              type="button"
              disabled={!item.available}
              onClick={() => {
                addToCart(item.id, qty);
                navigate('/cart');
              }}
              className="w-full py-3 px-4 rounded-lg bg-[#861319] text-[#F8F0D9] text-sm font-semibold hover:bg-[#630c11] disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <ShoppingBag className="w-4 h-4" />
              {item.available ? 'Add to Cart & Review' : 'Currently Unavailable'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
