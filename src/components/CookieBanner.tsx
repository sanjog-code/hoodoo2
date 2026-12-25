import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';

interface CookieBannerProps {
  onNavigateToCookiePolicy: () => void;
}

export const CookieBanner: React.FC<CookieBannerProps> = ({ onNavigateToCookiePolicy }) => {
  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('hoodoo_cookie_ack') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (isDismissed) {
      try {
        localStorage.setItem('hoodoo_cookie_ack', '1');
      } catch {}
    }
  }, [isDismissed]);

  if (isDismissed) return null;

  return (
    <aside aria-label="Cookie notice" className="w-full border-t border-stone-line bg-stone-slab text-stone-ink">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-2.5 flex items-center justify-between gap-4 text-[11px]">
        <div className="leading-snug text-stone-muted">
          <span>Essential browser storage preserves your atelier bag and lighting preference. </span>
          <button
            type="button"
            onClick={onNavigateToCookiePolicy}
            className="text-stone-ink font-semibold underline underline-offset-2 hover:text-ochre"
          >
            Cookie Policy
          </button>
        </div>
        <button
          type="button"
          onClick={() => setIsDismissed(true)}
          className="text-stone-muted hover:text-stone-ink p-1 shrink-0"
          aria-label="Dismiss cookie notice"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
};
