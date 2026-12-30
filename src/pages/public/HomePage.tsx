import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatIDR } from '../../lib/businessLogic';
import { BRAND_LOGO_PATH } from '../../lib/seedData';
import { DishArtwork } from '../../components/DishArtwork';

export function HomePage() {
  const { menuItems, categories, addToCart, settings } = useApp();
  const featured = menuItems.filter((m) => m.featured && m.available).slice(0, 3);
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div>
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-14 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-xs font-semibold tracking-wider text-[#861319]">
              Enak · Murah · Wareg
            </p>
            <h1 className="mt-3 font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#242424] leading-[1.08]">
              Crispy smashed chicken, stone-ground sambal, served warm every day.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#5C534A] max-w-xl leading-relaxed">
              Order dine-in or takeaway directly from the kitchen, reserve a table from our live seating layout, and track your meal status in real time.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/menu"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#861319] text-[#F8F0D9] text-sm font-semibold hover:bg-[#630c11] transition-colors whitespace-nowrap"
              >
                Explore Menu
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/reservation"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-[#242424]/25 text-[#242424] text-sm font-semibold hover:bg-[#F8F0D9] transition-colors whitespace-nowrap"
              >
                Reserve a Table
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#861319] rounded-2xl p-8 sm:p-10 flex flex-col items-center justify-center text-center text-[#F8F0D9] border border-[#630c11]">
            <img
              src={BRAND_LOGO_PATH}
              alt="AYAM PENYET 88 Enak Murah Wareg crest"
              referrerPolicy="no-referrer"
              className="w-56 h-56 sm:w-64 sm:h-64 rounded-xl object-cover shadow-xl"
            />
            <p className="mt-6 text-sm text-[#F8F0D9]/85 max-w-xs leading-relaxed">
              {settings.openHours} · {settings.address}
            </p>
          </div>
        </div>

        {/* Clean 4-column summary strip below hero */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#242424]/10 border border-[#242424]/10 rounded-xl overflow-hidden">
          {[
            { label: 'Signature Plates', value: `${menuItems.length} Items` },
            { label: 'Daily Hours', value: '10:00 – 22:00' },
            { label: 'Dine-In Seating', value: '9 Tables' },
            { label: 'Min Deposit', value: formatIDR(settings.minDepositAmount) },
          ].map((stat) => (
            <div key={stat.label} className="bg-white px-5 py-4">
              <p className="text-xs text-[#5C534A]">{stat.label}</p>
              <p className="mt-1 text-base font-semibold text-[#242424] tabular-nums">{stat.value}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Collection Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[#242424]/10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-3xl font-semibold text-[#242424]">
              Signature dishes
            </h2>
            <p className="mt-1 text-sm text-[#5C534A]">
              Prepared fresh with marinated poultry and daily house-pounded chilies.
            </p>
          </div>
          <Link to="/menu" className="text-sm font-semibold text-[#861319] hover:underline whitespace-nowrap">
            View full menu
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {featured.map((item) => (
            <article
              key={item.id}
              className="group bg-white rounded-xl border border-[#242424]/10 overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
            >
              <Link to={`/menu/${item.id}`} className="block overflow-hidden">
                <DishArtwork item={item} />
              </Link>
              <div className="p-5 flex-1 flex flex-col">
                <p className="text-xs text-[#5C534A]">
                  {categoryMap.get(item.categoryId) ?? 'Signature'} · {item.spiceLevel} spice
                </p>
                <Link to={`/menu/${item.id}`} className="mt-1 font-display text-xl font-semibold text-[#242424] hover:text-[#861319]">
                  {item.name}
                </Link>
                <p className="mt-2 text-sm text-[#5C534A] line-clamp-2 flex-1">{item.description}</p>
                <div className="mt-5 pt-4 border-t border-[#242424]/10 flex items-center justify-between gap-3">
                  <span className="text-base font-semibold tabular-nums text-[#242424]">
                    {formatIDR(item.price)}
                  </span>
                  <button
                    type="button"
                    onClick={() => addToCart(item.id, 1)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#861319] text-[#F8F0D9] text-xs font-semibold hover:bg-[#630c11] transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add to cart
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Hospitality Story & Operations Link */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[#242424]/10">
        <div className="bg-[#F8F0D9] border border-[#D9A441]/40 rounded-2xl p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8">
            <h2 className="font-display text-3xl font-semibold text-[#242424]">
              One kitchen platform for guests and staff
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#5C534A] max-w-2xl leading-relaxed">
              Guests enjoy smooth dine-in ordering and verified table reservations. Restaurant managers control floor-plan seating, recipe-based ingredient inventory, damaged-goods inspection, automated bookkeeping, and AI-assisted business analysis with human approval safeguards.
            </p>
          </div>
          <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
            <Link
              to="/customer/dashboard"
              className="py-2.5 px-5 rounded-lg bg-[#242424] text-[#F8F0D9] text-sm font-semibold text-center hover:bg-black transition-colors"
            >
              Open Customer Portal
            </Link>
            <Link
              to="/admin/dashboard"
              className="py-2.5 px-5 rounded-lg border border-[#242424]/25 bg-white text-[#242424] text-sm font-semibold text-center hover:bg-[#FBF7EC] transition-colors"
            >
              Open Admin Console
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
