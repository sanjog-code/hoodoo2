import React from 'react';
import { ArrowLeft, Truck, RotateCcw, ShieldCheck, HeartHandshake } from 'lucide-react';

interface PolicyPageProps {
  onBackToCatalog: () => void;
  onNavigateToCookiePolicy: () => void;
}

export const PolicyPage: React.FC<PolicyPageProps> = ({
  onBackToCatalog,
  onNavigateToCookiePolicy,
}) => {
  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-16">
      <button
        type="button"
        onClick={onBackToCatalog}
        className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-[0.16em] text-stone-muted hover:text-ochre transition-colors mb-10"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to Catalog</span>
      </button>

      <div className="max-w-3xl pb-10 border-b border-stone-line space-y-3">
        <h1 className="font-display text-5xl sm:text-6xl font-extrabold uppercase tracking-[-0.02em] text-stone-ink leading-none">
          SHIPPING, EXCHANGES &amp; CARE
        </h1>
        <p className="text-sm sm:text-base text-stone-muted">
          Straightforward atelier dispatch from Vernon, Los Angeles on every parcel.
        </p>
      </div>

      <div className="divide-y divide-stone-line border-b border-stone-line">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 py-8">
          <div className="md:col-span-4 flex items-center gap-3">
            <Truck className="w-5 h-5 text-ochre shrink-0" aria-hidden="true" />
            <h2 className="font-display text-2xl font-bold uppercase text-stone-ink">Worldwide Shipping</h2>
          </div>
          <div className="md:col-span-8 text-sm text-stone-ink/90 leading-relaxed space-y-2">
            <p>All flagship orders over $200 qualify for complimentary tracked express courier shipping across North America, Europe, and Asia-Pacific.</p>
            <p className="text-stone-muted">Domestic parcels depart within 48 hours of dye-lot inspection; international transit averages 5–9 business days.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 py-8">
          <div className="md:col-span-4 flex items-center gap-3">
            <RotateCcw className="w-5 h-5 text-ochre shrink-0" aria-hidden="true" />
            <h2 className="font-display text-2xl font-bold uppercase text-stone-ink">14-Day Size Exchange</h2>
          </div>
          <div className="md:col-span-8 text-sm text-stone-ink/90 leading-relaxed space-y-2">
            <p>Unworn garments with original woven tags and dust bags attached may be exchanged within 14 days of delivery for an alternate size or lot colorway.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 py-8">
          <div className="md:col-span-4 flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-ochre shrink-0" aria-hidden="true" />
            <h2 className="font-display text-2xl font-bold uppercase text-stone-ink">500GSM Washing Protocol</h2>
          </div>
          <div className="md:col-span-8 text-sm text-stone-ink/90 leading-relaxed space-y-2">
            <p>Turn pigment-dyed garments inside out and machine wash cold on gentle cycle with mild detergent. Lay flat on towel or line-dry in shade to preserve natural pigment patina and collar tension.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 py-8">
          <div className="md:col-span-4 flex items-center gap-3">
            <HeartHandshake className="w-5 h-5 text-ochre shrink-0" aria-hidden="true" />
            <h2 className="font-display text-2xl font-bold uppercase text-stone-ink">Privacy &amp; Storage</h2>
          </div>
          <div className="md:col-span-8 text-sm text-stone-ink/90 leading-relaxed space-y-3">
            <p>Bag state and theme selection stay local to your device.</p>
            <button
              type="button"
              onClick={onNavigateToCookiePolicy}
              className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-ochre underline underline-offset-4 hover:opacity-80"
            >
              Read Cookie Policy →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
