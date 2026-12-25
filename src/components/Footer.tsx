import React, { useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { HoodooLogo, BrandPalette } from './HoodooLogo';

import type { ProductCategory } from '../types';

interface FooterProps {
  onNavigate: (page: 'home' | 'about' | 'policy' | 'cookie-policy') => void;
  onSelectCategory?: (category: ProductCategory) => void;
  activePalette?: BrandPalette;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigate,
  onSelectCategory,
}) => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim() && email.includes('@')) {
      setSubscribed(true);
      setEmail('');
    }
  };

  const handleCatClick = (cat: 'hoodie' | 'tee' | 'kicks' | 'accessory') => {
    if (onSelectCategory) {
      onSelectCategory(cat);
    } else {
      onNavigate('home');
    }
    setTimeout(() => {
      document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  return (
    <footer className="w-full bg-stone-slab border-t border-stone-line text-stone-ink">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-stone-line">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-5">
            <HoodooLogo size="lg" showSubtitle={true} />
            <p className="text-sm text-stone-muted max-w-sm leading-relaxed">
              Los Angeles dye-house atelier. Small-batch 500GSM loopback fleece, pigment-washed tees, and vulcanized skate footwear.
            </p>

            {subscribed ? (
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-ochre py-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Lot release list confirmed.</span>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="max-w-sm space-y-2">
                <label
                  htmlFor="newsletter-email"
                  className="block text-[10px] font-mono font-medium uppercase tracking-[0.16em] text-stone-muted"
                >
                  DYE-LOT DISPATCH ALERTS
                </label>
                <div className="flex items-stretch border border-stone-line bg-stone-surface">
                  <input
                    id="newsletter-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="flex-1 px-3 py-2.5 text-xs bg-transparent text-stone-ink placeholder:text-stone-muted focus:outline-none min-w-0"
                  />
                  <button
                    type="submit"
                    className="px-4 bg-ochre hover:bg-ochre-hover text-white text-[11px] font-mono font-semibold uppercase tracking-[0.14em] transition-colors inline-flex items-center gap-1.5"
                  >
                    <span>JOIN</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Link Columns */}
          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
            <div>
              <h3 className="text-[10px] font-mono font-semibold uppercase tracking-[0.18em] text-stone-muted mb-4">
                SPECIMENS
              </h3>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => handleCatClick('hoodie')}
                    className="text-stone-ink hover:text-ochre transition-colors"
                  >
                    500GSM Hoodies
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleCatClick('tee')}
                    className="text-stone-ink hover:text-ochre transition-colors"
                  >
                    Pigment Tees
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleCatClick('kicks')}
                    className="text-stone-ink hover:text-ochre transition-colors"
                  >
                    Vulcanized Kicks
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleCatClick('accessory')}
                    className="text-stone-ink hover:text-ochre transition-colors"
                  >
                    Canvas &amp; Accessories
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[10px] font-mono font-semibold uppercase tracking-[0.18em] text-stone-muted mb-4">
                ATELIER
              </h3>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('about')}
                    className="text-stone-ink hover:text-ochre transition-colors"
                  >
                    About HOODOO
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('policy')}
                    className="text-stone-ink hover:text-ochre transition-colors"
                  >
                    Shipping &amp; Care
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[10px] font-mono font-semibold uppercase tracking-[0.18em] text-stone-muted mb-4">
                LEGAL
              </h3>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('cookie-policy')}
                    className="text-stone-ink hover:text-ochre transition-colors"
                  >
                    Cookie Policy
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px] font-mono uppercase tracking-[0.12em] text-stone-muted">
          <span>© 2026 HOODOO ATELIER LOS ANGELES</span>
          <span>VERNON DYE-HOUSE · WHITTIER · VENICE</span>
        </div>
      </div>
    </footer>
  );
};
