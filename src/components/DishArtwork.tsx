import React, { useId } from 'react';
import type { MenuItem } from '../types';

/**
 * Editorial SVG culinary plates crafted specifically for AYAM PENYET 88 menu cards
 * without broken external image URLs or unrequested image generation calls.
 */
export function DishArtwork({
  item,
  aspectClass = 'aspect-[4/3]',
}: {
  item: Pick<MenuItem, 'name' | 'accentColor' | 'dishIcon' | 'spiceLevel'>;
  aspectClass?: string;
}) {
  const gradId = useId();
  const bg = item.accentColor || '#861319';
  return (
    <div
      className={`relative w-full ${aspectClass} overflow-hidden flex items-center justify-center`}
      style={{
        background: `linear-gradient(135deg, ${bg} 0%, #2B1211 100%)`,
      }}
      role="img"
      aria-label={`${item.name} editorial illustration`}
    >
      <svg
        viewBox="0 0 240 180"
        className="w-full h-full opacity-95"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={gradId} cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#F8F0D9" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#F8F0D9" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="120" cy="90" r="88" fill={`url(#${gradId})`} />
        <circle cx="120" cy="90" r="56" fill="#F8F0D9" fillOpacity="0.96" />
        <circle cx="120" cy="90" r="49" fill="none" stroke="#D9A441" strokeWidth="1.5" strokeDasharray="3 4" />

        {item.dishIcon === 'chicken' && (
          <g transform="translate(80, 56)">
            <ellipse cx="42" cy="40" rx="28" ry="18" fill="#B86B22" />
            <ellipse cx="38" cy="36" rx="20" ry="12" fill="#D98B38" />
            <rect x="60" y="34" width="22" height="7" rx="3.5" fill="#F8F0D9" stroke="#C5B293" strokeWidth="1" transform="rotate(-18 60 34)" />
            <circle cx="24" cy="48" r="10" fill="#A61C1C" />
            <circle cx="22" cy="46" r="4" fill="#D93D2B" />
            <circle cx="52" cy="54" r="6" fill="#5D8C3E" />
            <circle cx="60" cy="49" r="5" fill="#7CA853" />
          </g>
        )}

        {item.dishIcon === 'duck' && (
          <g transform="translate(76, 54)">
            <ellipse cx="44" cy="40" rx="30" ry="19" fill="#6E3317" />
            <ellipse cx="40" cy="35" rx="22" ry="12" fill="#9A4E24" />
            <circle cx="26" cy="50" r="9" fill="#861319" />
            <circle cx="54" cy="24" r="4" fill="#D9A441" />
            <circle cx="62" cy="28" r="3" fill="#D9A441" />
            <circle cx="48" cy="22" r="2.5" fill="#D9A441" />
          </g>
        )}

        {item.dishIcon === 'side' && (
          <g transform="translate(82, 56)">
            <rect x="14" y="18" width="26" height="26" rx="4" fill="#D99B38" transform="rotate(-8 27 31)" />
            <rect x="42" y="24" width="28" height="22" rx="4" fill="#B56E27" transform="rotate(10 56 35)" />
            <circle cx="38" cy="52" r="8" fill="#861319" />
            <circle cx="56" cy="48" r="5" fill="#4E7D38" />
          </g>
        )}

        {item.dishIcon === 'drink' && (
          <g transform="translate(96, 48)">
            <polygon points="8,16 40,16 35,76 13,76" fill="#D98218" fillOpacity="0.9" stroke="#242424" strokeOpacity="0.2" strokeWidth="1.5" />
            <rect x="14" y="22" width="10" height="10" rx="2" fill="#F8F0D9" fillOpacity="0.65" transform="rotate(12 19 27)" />
            <rect x="24" y="34" width="9" height="9" rx="2" fill="#F8F0D9" fillOpacity="0.55" transform="rotate(-8 28 38)" />
            <line x1="28" y1="0" x2="22" y2="62" stroke="#861319" strokeWidth="3" strokeLinecap="round" />
          </g>
        )}

        {item.dishIcon === 'bundle' && (
          <g transform="translate(72, 50)">
            <circle cx="28" cy="30" r="18" fill="#B86B22" />
            <circle cx="64" cy="30" r="18" fill="#9E561B" />
            <circle cx="28" cy="58" r="14" fill="#F8F0D9" stroke="#D9A441" strokeWidth="2" />
            <circle cx="64" cy="58" r="14" fill="#861319" />
            <circle cx="46" cy="44" r="10" fill="#4E7D38" />
          </g>
        )}

        {item.dishIcon === 'rice' && (
          <g transform="translate(86, 56)">
            <circle cx="34" cy="34" r="24" fill="#F8F0D9" stroke="#E0D2B2" strokeWidth="2" />
            <circle cx="28" cy="28" r="2" fill="#C9A86A" />
            <circle cx="40" cy="32" r="2" fill="#C9A86A" />
            <circle cx="32" cy="40" r="2" fill="#C9A86A" />
          </g>
        )}

        <text
          x="120"
          y="164"
          textAnchor="middle"
          fill="#F8F0D9"
          fillOpacity="0.72"
          fontSize="9"
          fontFamily="Plus Jakarta Sans, sans-serif"
          letterSpacing="1.6"
        >
          AYAM PENYET 88
        </text>
      </svg>
    </div>
  );
}
