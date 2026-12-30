import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatIDR } from '../../lib/businessLogic';
import { DishArtwork } from '../../components/DishArtwork';
import { EmptyState, PageHeader } from '../../components/ui';

export function MenuPage() {
  const { categories, menuItems, addToCart } = useApp();
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [search, setSearch] = useState('');

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (activeCategory !== 'all' && item.categoryId !== activeCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, menuItems, search]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <PageHeader
        title="Full Menu"
        description="Browse available dishes, spice levels, and fresh packages. All prices are validated server-side at checkout."
        actions={
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#5C534A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dishes..."
              aria-label="Search menu items"
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#242424]/15 bg-white text-sm text-[#242424]"
            />
          </div>
        }
      />

      <div className="flex items-center gap-1 p-1 bg-[#F8F0D9] rounded-lg overflow-x-auto w-fit max-w-full" role="tablist" aria-label="Menu categories">
        <button
          type="button"
          role="tab"
          aria-selected={activeCategory === 'all'}
          onClick={() => setActiveCategory('all')}
          className={`px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap transition-colors ${
            activeCategory === 'all'
              ? 'bg-white text-[#861319] shadow-sm'
              : 'text-[#5C534A] hover:text-[#242424]'
          }`}
        >
          All Dishes
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={activeCategory === cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap transition-colors ${
              activeCategory === cat.id
                ? 'bg-white text-[#861319] shadow-sm'
                : 'text-[#5C534A] hover:text-[#242424]'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No dishes match your filter"
          description="Try clearing your search term or selecting a different category."
          action={
            <button
              type="button"
              onClick={() => {
                setActiveCategory('all');
                setSearch('');
              }}
              className="px-4 py-2 rounded-lg bg-[#861319] text-[#F8F0D9] text-xs font-semibold"
            >
              Reset filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="bg-white rounded-xl border border-[#242424]/10 overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
            >
              <Link to={`/menu/${item.id}`}>
                <DishArtwork item={item} />
              </Link>
              <div className="p-5 flex-1 flex flex-col">
                <p className="text-xs text-[#5C534A]">
                  {categoryMap.get(item.categoryId) ?? 'Menu'} · {item.spiceLevel} spice · ~{item.prepMinutes} min
                </p>
                <Link
                  to={`/menu/${item.id}`}
                  className="mt-1 font-display text-lg font-semibold text-[#242424] hover:text-[#861319]"
                >
                  {item.name}
                </Link>
                <p className="mt-2 text-sm text-[#5C534A] line-clamp-2 flex-1">{item.description}</p>
                <div className="mt-4 pt-4 border-t border-[#242424]/10 flex items-center justify-between gap-3">
                  <span className="text-base font-semibold tabular-nums text-[#242424]">
                    {formatIDR(item.price)}
                  </span>
                  {item.available ? (
                    <button
                      type="button"
                      onClick={() => addToCart(item.id, 1)}
                      aria-label={`Add ${item.name} to cart`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#861319] text-[#F8F0D9] text-xs font-semibold hover:bg-[#630c11] whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-[#861319]">Sold out</span>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
