import React from 'react';
import { ArrowLeft } from 'lucide-react';

interface CookiePolicyPageProps {
  onBackToCatalog: () => void;
}

export const CookiePolicyPage: React.FC<CookiePolicyPageProps> = ({ onBackToCatalog }) => {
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
          COOKIE &amp; STORAGE POLICY
        </h1>
        <p className="text-sm text-stone-muted">
          Updated December 2026. HOODOO stores essential bag and display settings directly in browser storage with zero third-party ad trackers.
        </p>
      </div>

      <div className="divide-y divide-stone-line border-b border-stone-line">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 py-8">
          <div className="md:col-span-4">
            <h2 className="font-display text-2xl font-bold uppercase text-stone-ink">Essential Storage</h2>
          </div>
          <div className="md:col-span-8 text-sm text-stone-ink/90 leading-relaxed space-y-2">
            <p><code className="font-mono text-xs bg-stone-slab px-1.5 py-0.5">hoodoo_cart</code> preserves selected lot pieces, sizes, and quantities across navigation and reloads.</p>
            <p><code className="font-mono text-xs bg-stone-slab px-1.5 py-0.5">hoodoo_theme</code> remembers your choice between daylight limestone and smoked kiln mode.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 py-8">
          <div className="md:col-span-4">
            <h2 className="font-display text-2xl font-bold uppercase text-stone-ink">Control &amp; Clearing</h2>
          </div>
          <div className="md:col-span-8 text-sm text-stone-muted leading-relaxed">
            <p>You can clear site data at any time through your browser settings without impacting catalog browsing or 3D garment inspection.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
