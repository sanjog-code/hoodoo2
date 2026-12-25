import React from 'react';
import { ArrowLeft } from 'lucide-react';

interface AboutPageProps {
  onBackToCatalog: () => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onBackToCatalog }) => {
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-16">
      <button
        type="button"
        onClick={onBackToCatalog}
        className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-[0.16em] text-stone-muted hover:text-ochre transition-colors mb-10"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to Catalog</span>
      </button>

      <div className="max-w-3xl pb-12 border-b border-stone-line space-y-4">
        <h1 className="font-display text-5xl sm:text-6xl font-extrabold uppercase tracking-[-0.02em] text-stone-ink leading-[0.95]">
          BUILT FOR THE CONCRETE. ZERO FAST-FASHION SHORTCUTS.
        </h1>
        <p className="text-base sm:text-lg text-stone-muted leading-relaxed">
          Los Angeles Atelier &middot; &ldquo;If your hoodie loses structure after three washes, it wasn&rsquo;t milled for concrete.&rdquo;
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-14 py-12 border-b border-stone-line">
        <div className="md:col-span-5 space-y-3">
          <h2 className="font-display text-2xl font-bold uppercase tracking-tight text-stone-ink">
            The Dye-House Standard
          </h2>
          <p className="text-sm text-stone-muted leading-relaxed">
            Forged between Vernon dye vats, Whittier Boulevard meets, and Venice skate plazas, HOODOO eliminates thin blanks and synthetic stretch blends in favor of architectural cotton structure.
          </p>
        </div>

        <div className="md:col-span-7 space-y-6 text-sm sm:text-base text-stone-ink/90 leading-relaxed">
          <p>
            Every core fleece runs between <strong>480GSM and 500GSM</strong>—heavy enough to cut wind on an evening freeway cruise and structured enough to drape cleanly from dropped shoulder seams without collapsing. Each of our <strong>12 archive lots</strong> across hoodies, tees, footwear, and 18oz canvas carry goods is drafted at <strong>1:1 metric scale in Blender 5.3.0</strong> and stamped with our crosshair emblem.
          </p>
          <p>
            Graphics pull from West Coast calligraphy, hydraulic pinstriping, and band-cut pigment washes using breathable discharge ink that binds directly into raw combed cotton fibers.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 border-l border-t border-stone-line">
            <div className="border-r border-b border-stone-line p-4 space-y-1.5 bg-stone-slab/50">
              <span className="font-display text-3xl font-extrabold text-stone-ink block tabular-lot">
                500 GSM
              </span>
              <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-ochre">
                Loopback Armor
              </h3>
              <p className="text-xs text-stone-muted">Unbrushed interior loft that holds sculptural boxy form.</p>
            </div>
            <div className="border-r border-b border-stone-line p-4 space-y-1.5 bg-stone-slab/50">
              <span className="font-display text-3xl font-extrabold text-stone-ink block">
                PIGMENT
              </span>
              <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-ochre">
                Small-Lot Dye
              </h3>
              <p className="text-xs text-stone-muted">Mineral-bathed garments washed in Vernon for sun-faded patina.</p>
            </div>
            <div className="border-r border-b border-stone-line p-4 space-y-1.5 bg-stone-slab/50">
              <span className="font-display text-3xl font-extrabold text-stone-ink block">
                VULCANIZED
              </span>
              <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-ochre">
                Gum Cupsole
              </h3>
              <p className="text-xs text-stone-muted">Dual-density rubber soles engineered for concrete grip.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="pt-12">
        <div className="flex items-baseline justify-between mb-6">
          <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-stone-ink">
            Studio Environment
          </h2>
          <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-stone-muted">
            VERNON • WHITTIER • VENICE
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 border-l border-t border-stone-line">
          {[
            {
              img: '/assets/editorial_graded/brand_identity.webp',
              alt: 'HOODOO cotton cardstock hangtags with crosshair emblem, dye swatches, and shears',
              title: 'Crosshair Identity',
              meta: 'Hangtags & Mineral Swatches',
            },
            {
              img: '/assets/editorial_graded/lookbook_05.webp',
              alt: '18oz canvas tote, ribbed dock beanie, and crosshair sage cap on limestone',
              title: '18oz Carry & Headwear',
              meta: 'Hardware & Twill Program',
            },
            {
              img: '/assets/editorial_graded/lookbook_01.webp',
              alt: 'Vernon dye-house rack holding five 500GSM pigment hoodies',
              title: 'Vernon Dye Rack',
              meta: 'Small-Batch Lot Aging',
            },
          ].map((panel) => (
            <div key={panel.title} className="border-r border-b border-stone-line bg-stone-ground">
              <div className="aspect-[4/5] w-full overflow-hidden bg-stone-slab">
                <img
                  src={panel.img}
                  alt={panel.alt}
                  loading="lazy"
                  width={880}
                  height={1100}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 border-t border-stone-line">
                <h3 className="font-display text-xl font-bold uppercase text-stone-ink">{panel.title}</h3>
                <p className="text-xs font-mono uppercase tracking-wider text-stone-muted mt-0.5">{panel.meta}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-14 pt-8 border-t border-stone-line flex items-center justify-between">
        <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-stone-muted">
          HOODOO ATELIER LOS ANGELES
        </span>
        <button
          type="button"
          onClick={onBackToCatalog}
          className="px-6 py-3 bg-ochre hover:bg-ochre-hover text-white text-xs font-mono font-semibold uppercase tracking-[0.16em] transition-colors"
        >
          Shop Collection
        </button>
      </div>
    </div>
  );
};
