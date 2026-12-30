import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { BRAND_LOGO_PATH } from '../../lib/seedData';
import { PageHeader } from '../../components/ui';

export function AboutPage() {
  const { settings } = useApp();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <PageHeader
        title="About AYAM PENYET 88"
        description="Built on the simple promise of Enak, Murah, Wareg — generous Indonesian comfort food backed by disciplined kitchen operations."
      />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
        <div className="md:col-span-5 bg-[#861319] rounded-2xl p-8 flex items-center justify-center">
          <img
            src={BRAND_LOGO_PATH}
            alt="Ayam Penyet 88 emblem"
            referrerPolicy="no-referrer"
            className="w-56 h-56 rounded-xl object-cover"
          />
        </div>
        <div className="md:col-span-7 space-y-4 text-sm sm:text-base text-[#5C534A] leading-relaxed">
          <h2 className="font-display text-2xl font-semibold text-[#242424]">
            Traditional recipes, modern reliability
          </h2>
          <p>
            Every chicken quarter and duck half is braised in galangal, lemongrass, turmeric, and bay leaf before hitting hot oil to order. Our sambal korek is stone-ground fresh throughout the day so heat and aroma stay consistent.
          </p>
          <p>
            Behind the dining counter, AYAM PENYET 88 Smart Business Management connects ordering, deposit-verified reservations, recipe-based ingredient inventory, damaged-goods inspection logs, and traceable bookkeeping in one unified platform.
          </p>
          <div className="pt-3 flex flex-wrap gap-3">
            <Link to="/menu" className="px-5 py-2.5 rounded-lg bg-[#861319] text-[#F8F0D9] text-sm font-semibold">
              Order Now
            </Link>
            <Link to="/reservation" className="px-5 py-2.5 rounded-lg border border-[#242424]/20 text-[#242424] text-sm font-semibold">
              Reserve a Table
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-[#242424]/10 pt-8">
        <div>
          <h3 className="font-semibold text-[#242424]">Location</h3>
          <p className="mt-1.5 text-sm text-[#5C534A]">{settings.address}</p>
        </div>
        <div>
          <h3 className="font-semibold text-[#242424]">Opening Hours</h3>
          <p className="mt-1.5 text-sm text-[#5C534A]">{settings.openHours}</p>
        </div>
        <div>
          <h3 className="font-semibold text-[#242424]">Direct Contact</h3>
          <p className="mt-1.5 text-sm text-[#5C534A] tabular-nums">{settings.phone}</p>
        </div>
      </div>
    </div>
  );
}
