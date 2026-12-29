import React, { useMemo, useState } from 'react';
import { Box, Search, X } from 'lucide-react';
import type { Product, ProductCategory } from '../types';
import { BrandPalette } from './HoodooLogo';

interface CatalogGridProps {
  products: Product[];
  selectedCategory: ProductCategory;
  onSelectCategory: (cat: ProductCategory) => void;
  onAddToCart: (product: Product, size: string, color: string) => void;
  onOpenStudio: (product: Product, color?: string) => void;
  onSelectSpotlight: (product: Product) => void;
  activePalette?: BrandPalette;
}

export const CatalogGrid: React.FC<CatalogGridProps> = ({
  products,
  selectedCategory,
  onSelectCategory,
  onAddToCart,
  onOpenStudio,
  onSelectSpotlight,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');
  const [selectedSwatches, setSelectedSwatches] = useState<Record<string, string>>({});
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const counts = useMemo(() => {
    return {
      all: products.length,
      hoodie: products.filter((p) => p.category === 'hoodie').length,
      tee: products.filter((p) => p.category === 'tee').length,
      kicks: products.filter((p) => p.category === 'kicks').length,
      accessory: products.filter((p) => p.category === 'accessory').length,
    };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.subtitle?.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.swatches?.some((s) => s.name.toLowerCase().includes(q))
      );
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [products, selectedCategory, searchQuery, sortBy]);

  const tabs: { id: ProductCategory; label: string; count: number }[] = [
    { id: 'all', label: 'ALL', count: counts.all },
    { id: 'hoodie', label: 'HOODIES', count: counts.hoodie },
    { id: 'tee', label: 'TEES', count: counts.tee },
    { id: 'kicks', label: 'KICKS', count: counts.kicks },
    { id: 'accessory', label: 'ACCESSORIES', count: counts.accessory },
  ];

  return (
    <section
      id="catalog"
      className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20"
      aria-label="Atelier Catalog"
    >
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-stone-line">
        <div>
          <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-[-0.02em] text-stone-ink leading-none">
            ATELIER SPECIMEN INDEX
          </h2>
          <p className="mt-2 text-sm text-stone-muted max-w-xl">
            Twelve exact dye-house lots: 500GSM fleece, heavyweight pigment tees, suede footwear, and 18oz carry goods. Inspect every piece at 1:1 metric scale in 3D.
          </p>
        </div>

        {/* Search & Sort Controls */}
        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="relative flex-1 md:w-56 border-b border-stone-line">
            <Search
              className="w-3.5 h-3.5 text-stone-muted absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter lot or pigment..."
              aria-label="Filter catalog specimens"
              className="w-full pl-5 pr-6 py-2 text-xs bg-transparent text-stone-ink placeholder:text-stone-muted focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-0 top-1/2 -translate-y-1/2 text-stone-muted hover:text-stone-ink p-1"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'featured' | 'price-asc' | 'price-desc')}
            aria-label="Sort catalog"
            className="text-[11px] font-mono uppercase tracking-wider bg-transparent border-b border-stone-line py-2 pr-2 text-stone-ink focus:outline-none cursor-pointer"
          >
            <option value="featured" className="bg-stone-ground text-stone-ink">
              Featured
            </option>
            <option value="price-asc" className="bg-stone-ground text-stone-ink">
              Price: Low–High
            </option>
            <option value="price-desc" className="bg-stone-ground text-stone-ink">
              Price: High–Low
            </option>
          </select>
        </div>
      </div>

      {/* Category Filter Ledger */}
      <div
        className="flex items-center gap-6 sm:gap-8 border-b border-stone-line overflow-x-auto"
        role="tablist"
        aria-label="Product categories"
      >
        {tabs.map((tab) => {
          const isActive = selectedCategory === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectCategory(tab.id)}
              className={`shrink-0 py-3.5 text-[11px] font-mono uppercase tracking-[0.16em] tabular-lot border-b-2 transition-colors ${
                isActive
                  ? 'border-ochre text-ochre font-bold'
                  : 'border-transparent text-stone-muted hover:text-stone-ink'
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          );
        })}
      </div>

      {/* Empty State */}
      {filteredProducts.length === 0 ? (
        <div className="py-20 text-center border-b border-stone-line space-y-4">
          <p className="text-sm font-mono uppercase tracking-wider text-stone-muted">
            No specimens match &ldquo;{searchQuery}&rdquo; in {selectedCategory.toUpperCase()}.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              onSelectCategory('all');
            }}
            className="px-5 py-2.5 bg-ochre text-white text-xs font-mono uppercase tracking-[0.14em]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        /* Architectural Hairline Grid */
        <div className="grid grid-cols-2 lg:grid-cols-4 border-l border-stone-line">
          {filteredProducts.map((item, idx) => {
            const activeColor = selectedSwatches[item.id] || item.swatches?.[0]?.name || 'Default';
            const activeSwatch = item.swatches?.find((s) => s.name === activeColor);
            const frontImg = activeSwatch?.image || item.image;
            const backImg = activeSwatch?.backImage || item.backImage;
            const isHovered = hoveredId === item.id;
            const displayImg = isHovered && backImg ? backImg : frontImg;
            const defaultSize = item.sizes.includes('L') ? 'L' : item.sizes[0] || 'L';

            return (
              <article
                key={item.id}
                onMouseEnter={() => setHoveredId(item.id)}
                onMouseLeave={() => setHoveredId(null)}
                className="border-r border-b border-stone-line bg-stone-ground hover:bg-stone-slab/60 transition-colors p-3 sm:p-4 flex flex-col justify-between gap-3"
              >
                {/* Top Specimen Bar */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono uppercase tracking-[0.14em] tabular-lot text-stone-muted">
                    {item.lot} · {item.category === 'accessory' ? 'ACC' : item.category.toUpperCase()}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenStudio(item, activeColor)}
                    className="inline-flex items-center gap-1 text-[10px] font-mono font-medium uppercase tracking-[0.12em] text-stone-muted hover:text-ochre transition-colors py-0.5 px-1"
                    aria-label={`Inspect ${item.name} in 3D`}
                  >
                    <Box className="w-3 h-3" aria-hidden="true" />
                    <span>3D</span>
                  </button>
                </div>

                {/* Seamless Transparent Cutout Plate */}
                <button
                  type="button"
                  onClick={() => {
                    onSelectSpotlight(item);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="relative aspect-[4/5] w-full bg-stone-slab/65 flex items-center justify-center p-2 sm:p-3 overflow-hidden focus-visible:ring-2 focus-visible:ring-ochre"
                  aria-label={`Feature ${item.name} in main lot spotlight`}
                >
                  <img
                    src={displayImg}
                    alt={`${item.name} (${activeColor})`}
                    loading="eager"
                    decoding="sync"
                    width={800}
                    height={920}
                    className="w-full h-full object-contain drop-shadow-[0_10px_14px_rgba(20,20,19,0.18)] transition-transform duration-300 hover:scale-[1.04]"
                  />
                </button>

                {/* Title + Tabular Price */}
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSpotlight(item);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="text-left font-display text-base sm:text-xl font-bold uppercase tracking-tight leading-[1.05] text-stone-ink hover:text-ochre transition-colors"
                      title={item.name}
                    >
                      {item.name}
                    </button>
                    <span className="shrink-0 font-mono text-xs sm:text-sm font-semibold tabular-lot text-stone-ink">
                      ${item.price}
                    </span>
                  </div>

                  {/* Swatches & Direct Add */}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5">
                      {item.swatches?.map((sw) => {
                        const chosen = sw.name === activeColor;
                        return (
                          <button
                            key={sw.name}
                            type="button"
                            onClick={() =>
                              setSelectedSwatches((prev) => ({ ...prev, [item.id]: sw.name }))
                            }
                            aria-label={`${item.name} colorway ${sw.name}`}
                            title={sw.name}
                            className={`w-4 h-4 rounded-full border border-stone-line transition-transform ${
                              chosen
                                ? 'ring-1 ring-stone-ink ring-offset-1 ring-offset-stone-ground scale-110'
                                : 'opacity-80 hover:opacity-100'
                            }`}
                            style={{ backgroundColor: sw.color }}
                          />
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => onAddToCart(item, defaultSize, activeColor)}
                      className="px-2.5 py-1.5 bg-ochre hover:bg-ochre-hover text-white text-[10px] font-mono font-semibold uppercase tracking-[0.14em] transition-colors rounded-[2px] shrink-0"
                    >
                      + BAG
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
