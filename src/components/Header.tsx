import React from 'react';
import { HoodooLogo, BrandPalette } from './HoodooLogo';

interface HeaderProps {
  cartCount: number;
  onOpenCart: () => void;
  onNavigate: (page: 'home' | 'about' | 'policy' | 'cookie-policy') => void;
  onOpenStudio: () => void;
  activePage: 'home' | 'about' | 'policy' | 'cookie-policy';
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  activePalette?: BrandPalette;
  onSelectPalette?: (palette: BrandPalette) => void;
}

export const Header: React.FC<HeaderProps> = ({
  cartCount,
  onOpenCart,
  onNavigate,
  activePage,
  isDarkMode,
  onToggleDarkMode,
  activePalette = 'silver',
}) => {
  return (
    <header className="sticky top-0 z-40 w-full bg-stone-ground/95 backdrop-blur-sm border-b border-stone-line">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-14 flex items-center justify-between gap-2">
        {/* Left: Origin Stack + Desktop Secondary Nav */}
        <div className="flex items-center gap-6 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ochre rounded-sm"
            aria-label="HOODOO Home"
          >
            <span className="block text-[9px] font-medium tracking-[0.14em] uppercase text-stone-ink leading-none">
              LOS ANGELES
            </span>
            <span className="block w-8 h-px bg-stone-line my-1" aria-hidden="true" />
            <span className="block text-[8px] sm:text-[9px] font-normal tracking-[0.11em] uppercase text-stone-muted leading-[1.15]">
              HEAVYWEIGHT STREETWEAR ATELIER
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-5" aria-label="Primary navigation">
            <a
              href="#catalog"
              onClick={(e) => {
                if (activePage !== 'home') {
                  e.preventDefault();
                  onNavigate('home');
                  setTimeout(() => {
                    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
                  }, 80);
                }
              }}
              className={`text-[11px] font-medium uppercase tracking-[0.14em] transition-colors ${
                activePage === 'home'
                  ? 'text-stone-ink underline underline-offset-4 decoration-ochre decoration-2'
                  : 'text-stone-muted hover:text-stone-ink'
              }`}
            >
              Catalog
            </a>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className={`text-[11px] font-medium uppercase tracking-[0.14em] transition-colors ${
                activePage === 'about'
                  ? 'text-stone-ink underline underline-offset-4 decoration-ochre decoration-2'
                  : 'text-stone-muted hover:text-stone-ink'
              }`}
            >
              Atelier
            </button>
            <button
              type="button"
              onClick={() => onNavigate('policy')}
              className={`text-[11px] font-medium uppercase tracking-[0.14em] transition-colors ${
                activePage === 'policy'
                  ? 'text-stone-ink underline underline-offset-4 decoration-ochre decoration-2'
                  : 'text-stone-muted hover:text-stone-ink'
              }`}
            >
              Care
            </button>
          </nav>
        </div>

        {/* Center: Crisp Gothic Wordmark */}
        <div className="shrink-0 flex justify-center">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ochre rounded-sm py-1"
            aria-label="HOODOO Storefront"
          >
            <HoodooLogo size="md" palette={activePalette} showSubtitle={false} />
          </button>
        </div>

        {/* Right: LA Lighting Toggle + BAG */}
        <div className="flex items-center justify-end gap-4 sm:gap-5 flex-1">
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="inline-flex flex-col items-center text-[10px] font-mono font-medium uppercase tracking-[0.14em] text-stone-ink hover:text-ochre transition-colors py-1"
            aria-label={isDarkMode ? 'Switch to daylight limestone mode' : 'Switch to smoked kiln mode'}
            title={isDarkMode ? 'Switch to Daylight Limestone' : 'Switch to Smoked Kiln'}
          >
            <span>{isDarkMode ? 'LIGHT' : 'DARK'}</span>
            <span className="w-full h-px bg-stone-ink mt-0.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="text-[11px] font-mono font-medium uppercase tracking-[0.12em] tabular-lot text-stone-ink hover:text-ochre transition-colors py-1.5"
            aria-label={`Open shopping bag with ${cartCount} item${cartCount === 1 ? '' : 's'}`}
          >
            BAG ({cartCount})
          </button>
        </div>
      </div>
    </header>
  );
};
