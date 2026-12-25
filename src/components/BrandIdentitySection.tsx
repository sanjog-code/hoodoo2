import React from 'react';
import { BRAND_DYE_LOTS } from '../data/products';

export const BrandIdentitySection: React.FC = () => {
  return (
    <section
      id="identity"
      className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20 border-t border-stone-line"
      aria-label="HOODOO Atelier Brand Identity"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 border border-stone-line bg-stone-ground">
        {/* Left: Brand Philosophy, Crosshair Emblem & Dye-Lot Swatch Table */}
        <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-8 border-b lg:border-b-0 lg:border-r border-stone-line">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              {/* Crisp geometric HOODOO Crosshair Monogram Mark */}
              <svg
                width="36"
                height="36"
                viewBox="0 0 36 36"
                fill="none"
                className="text-stone-ink shrink-0"
                role="img"
                aria-label="HOODOO Crosshair Monogram"
              >
                <circle cx="18" cy="18" r="10.5" stroke="currentColor" strokeWidth="1.5" />
                <line x1="18" y1="2" x2="18" y2="34" stroke="currentColor" strokeWidth="1.5" />
                <line x1="2" y1="18" x2="34" y2="18" stroke="currentColor" strokeWidth="1.5" />
                <circle cx="18" cy="18" r="2.2" fill="#B54A28" />
              </svg>
              <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-stone-muted">
                VERNON ATELIER · EST. 2024
              </span>
            </div>

            <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-[-0.02em] leading-[0.95] text-stone-ink">
              ONE DYE HOUSE. TWELVE EXACT LOTS.
            </h2>

            <p className="text-sm text-stone-muted leading-relaxed max-w-lg">
              Every HOODOO garment, shoe, and carry piece shares one mineral dye palette, unbleached cardstock hangtags stamped with our crosshair emblem, and exact 1:1 metric 3D CAD geometry modeled directly in Blender 5.3.0.
            </p>
          </div>

          {/* 6-Color Mineral Dye Lot Swatches */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-stone-line pb-2">
              <span className="text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-stone-ink">
                Mineral Dye-Lot Standards
              </span>
              <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-stone-muted">
                6 ARCHIVE PIGMENTS
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3">
              {BRAND_DYE_LOTS.map((lot) => (
                <div key={lot.code} className="flex items-center gap-2.5">
                  <span
                    className="w-7 h-7 rounded-full border border-stone-line shrink-0"
                    style={{ backgroundColor: lot.hex }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <span className="block text-[11px] font-mono font-semibold text-stone-ink leading-tight">
                      {lot.name}
                    </span>
                    <span className="block text-[9px] font-mono text-stone-muted uppercase tabular-lot">
                      {lot.code}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3 Metric Craft Specs */}
          <div className="grid grid-cols-3 border-t border-stone-line pt-5 gap-4">
            <div>
              <span className="font-display text-2xl sm:text-3xl font-extrabold text-stone-ink tabular-lot block leading-none">
                500GSM
              </span>
              <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-stone-muted mt-1 block">
                Core Fleece
              </span>
            </div>
            <div>
              <span className="font-display text-2xl sm:text-3xl font-extrabold text-stone-ink tabular-lot block leading-none">
                18 OZ
              </span>
              <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-stone-muted mt-1 block">
                Duck Canvas
              </span>
            </div>
            <div>
              <span className="font-display text-2xl sm:text-3xl font-extrabold text-stone-ink tabular-lot block leading-none">
                1 : 1
              </span>
              <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-stone-muted mt-1 block">
                Blender Metric
              </span>
            </div>
          </div>
        </div>

        {/* Right: Brand Identity Flat-Lay Photograph */}
        <div className="lg:col-span-6 relative bg-stone-slab overflow-hidden min-h-[300px]">
          <img
            src="/assets/editorial_graded/brand_identity.webp"
            alt="HOODOO cotton cardstock hangtags with crosshair emblem, woven satin labels, rust-ochre dye swatches, brass pins, and steel shears"
            width={1320}
            height={880}
            loading="eager"
            decoding="sync"
            className="w-full h-full object-cover object-center"
          />
        </div>
      </div>
    </section>
  );
};
