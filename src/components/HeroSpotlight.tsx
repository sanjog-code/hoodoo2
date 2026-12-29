import React, { useState, useEffect } from 'react';
import { ArrowRight, Box, Plus } from 'lucide-react';
import type { Product } from '../types';
import { BrandPalette } from './HoodooLogo';

interface HeroSpotlightProps {
  product: Product;
  onAddToCart: (product: Product, size: string, color: string) => void;
  onOpenStudio: (product: Product, color?: string) => void;
  onSelectCategoryJump: (category: 'hoodie' | 'tee' | 'kicks' | 'accessory') => void;
  spotlightItems: Product[];
  onSelectSpotlight: (product: Product) => void;
  activePalette?: BrandPalette;
}

export const HeroSpotlight: React.FC<HeroSpotlightProps> = ({
  product,
  onAddToCart,
  onOpenStudio,
  onSelectCategoryJump,
  spotlightItems,
  onSelectSpotlight,
}) => {
  const [selectedSize, setSelectedSize] = useState<string>(
    product.sizes.includes('L') ? 'L' : product.sizes[0] || 'L'
  );
  const [selectedColor, setSelectedColor] = useState<string>(
    product.swatches?.[0]?.name || 'Asphalt Charcoal'
  );
  const [viewSide, setViewSide] = useState<'front' | 'back'>('front');

  useEffect(() => {
    setSelectedColor(product.swatches?.[0]?.name || 'Asphalt Charcoal');
    setSelectedSize(product.sizes.includes('L') ? 'L' : product.sizes[0] || 'L');
    setViewSide('front');
  }, [product]);

  const activeSwatch = product.swatches?.find((s) => s.name === selectedColor);
  const frontImg = activeSwatch?.image || product.image;
  const backImg = activeSwatch?.backImage || product.backImage || frontImg;
  const displayImage = viewSide === 'back' ? backImg : frontImg;

  const weightStamp = product.weightStamp || '500GSM';
  const lotStamp = product.lot || 'LOT 01';

  // Category-aware physical scale so hoodies, tees, low-top kicks & accessories sit balanced & above the fold
  const stageScaleClass =
    product.category === 'kicks'
      ? 'w-[86%] max-w-[390px] sm:max-w-[445px] lg:max-w-[485px] -mt-[15%] sm:-mt-[13%] lg:-mt-[13%]'
      : product.category === 'accessory'
        ? product.id === 'ac-01'
          ? 'w-[72%] max-w-[310px] sm:max-w-[360px] lg:max-w-[400px] -mt-[17%] sm:-mt-[15%] lg:-mt-[13%]'
          : 'w-[70%] max-w-[300px] sm:max-w-[350px] lg:max-w-[390px] -mt-[13%] sm:-mt-[11%] lg:-mt-[9%]'
        : product.category === 'tee'
          ? 'w-[76%] max-w-[330px] sm:max-w-[385px] lg:max-w-[425px] -mt-[18%] sm:-mt-[16%] lg:-mt-[14%]'
          : 'w-[80%] max-w-[355px] sm:max-w-[410px] lg:max-w-[455px] -mt-[19%] sm:-mt-[17%] lg:-mt-[15%]';

  const stageAspectClass =
    product.category === 'kicks'
      ? 'aspect-[800/560]'
      : product.category === 'accessory' && product.id !== 'ac-01'
        ? 'aspect-[800/660]'
        : 'aspect-[800/920]';

  return (
    <section
      className="w-full max-w-[1440px] mx-auto border-b border-stone-line"
      aria-label="Featured Lot Spotlight"
    >
      {/* Wall Stamp + Limestone Plinth Stage */}
      <div className="relative limestone-wall overflow-hidden pt-2 sm:pt-3 lg:pt-5">
        <div className="max-w-[1160px] mx-auto px-3 sm:px-6 relative">
          {/* Monumental Full-Span Stamped Wall Display */}
          <div className="relative z-0 select-none pointer-events-none">
            <h1 className="font-display font-extrabold uppercase text-stone-ink/90 text-[clamp(5.25rem,27.5vw,13.5rem)] leading-[0.80] tracking-[-0.02em] w-full text-center">
              {weightStamp}
            </h1>
            <div className="flex items-start justify-between mt-1 sm:mt-2 px-0.5">
              <span className="font-display font-extrabold uppercase text-stone-ink/90 text-[clamp(2.3rem,10.5vw,5.25rem)] leading-[0.86] tracking-[-0.02em]">
                {lotStamp}
              </span>
              <span className="hidden md:block max-w-[260px] text-right text-xs font-mono uppercase tracking-[0.1em] text-stone-muted pt-1 leading-snug">
                {product.name}
                <br />
                {selectedColor}
              </span>
            </div>
          </div>

          {/* Grounded Transparent Cutout Specimen anchored directly onto the Limestone Plinth */}
          <div className={`relative z-10 pb-3 sm:pb-5 flex flex-col items-center mx-auto ${stageScaleClass}`}>
            <div className={`relative w-full ${stageAspectClass} flex items-end justify-center`}>
              <img
                src={displayImage}
                alt={`${product.name} in ${selectedColor} (${viewSide} view)`}
                width={800}
                height={920}
                fetchPriority="high"
                decoding="sync"
                className="relative z-10 w-full h-full object-contain object-bottom drop-shadow-[10px_14px_18px_rgba(20,20,19,0.26)] transition-opacity duration-200"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Single-Horizon Control Dock: FRONT/BACK/3D | DYE LOT/PIGMENT | SIZE */}
      <div className="bg-stone-ground border-t border-stone-line">
        <div className="max-w-[1160px] mx-auto px-2.5 sm:px-6 py-2.5 sm:py-3 grid grid-cols-12 items-center border-b border-stone-line">
          {/* View Switcher */}
          <div
            className="col-span-5 sm:col-span-4 flex items-center gap-2 sm:gap-5 pr-1.5 sm:pr-4 border-r border-stone-line h-full"
            role="tablist"
            aria-label="Specimen views"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewSide === 'front'}
              onClick={() => setViewSide('front')}
              className={`text-[9px] sm:text-[11px] font-mono uppercase tracking-[0.08em] sm:tracking-[0.12em] py-1 border-b-2 transition-colors ${
                viewSide === 'front'
                  ? 'border-ochre text-ochre font-bold'
                  : 'border-transparent text-stone-muted hover:text-stone-ink'
              }`}
            >
              FRONT
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewSide === 'back'}
              onClick={() => setViewSide('back')}
              className={`text-[9px] sm:text-[11px] font-mono uppercase tracking-[0.08em] sm:tracking-[0.12em] py-1 border-b-2 transition-colors ${
                viewSide === 'back'
                  ? 'border-ochre text-ochre font-bold'
                  : 'border-transparent text-stone-muted hover:text-stone-ink'
              }`}
            >
              BACK
            </button>
            <button
              type="button"
              onClick={() => onOpenStudio(product, selectedColor)}
              className="inline-flex items-center gap-0.5 sm:gap-1 text-[9px] sm:text-[11px] font-mono uppercase tracking-[0.08em] sm:tracking-[0.12em] py-1 border-b-2 border-transparent text-stone-muted hover:text-stone-ink transition-colors"
              aria-label="Inspect garment in interactive 3D Studio"
            >
              <span>3D</span>
              <Box className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Dye Lot Pigment Swatches */}
          <div className="col-span-3 sm:col-span-4 flex flex-col justify-center px-1.5 sm:px-5 border-r border-stone-line h-full">
            <span className="text-[8px] sm:text-[9px] font-mono uppercase tracking-[0.1em] sm:tracking-[0.12em] text-stone-muted mb-1 truncate">
              PIGMENT
            </span>
            <div className="flex items-center gap-1 sm:gap-2.5" role="radiogroup" aria-label="Colorway pigment swatch">
              {(product.swatches || []).map((swatch) => {
                const isSelected = selectedColor === swatch.name;
                return (
                  <button
                    key={swatch.name}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelectedColor(swatch.name)}
                    title={swatch.name}
                    aria-label={`Select colorway ${swatch.name}`}
                    className={`w-4 h-4 sm:w-6 sm:h-6 rounded-full border border-stone-line transition-transform shrink-0 ${
                      isSelected
                        ? 'ring-2 ring-stone-ink ring-offset-1 sm:ring-offset-2 ring-offset-stone-ground scale-105'
                        : 'opacity-85 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: swatch.color }}
                  />
                );
              })}
            </div>
          </div>

          {/* Compact Size Selector */}
          <div className="col-span-4 flex flex-col justify-center pl-1.5 sm:pl-5 h-full min-w-0">
            <span className="text-[8px] sm:text-[9px] font-mono uppercase tracking-[0.12em] text-stone-muted mb-1">
              SIZE
            </span>
            <div className="flex items-center gap-0.5 sm:gap-1.5 flex-wrap" role="radiogroup" aria-label="Garment size">
              {product.sizes.map((size) => {
                const isSelected = selectedSize === size;
                const isShoeSize = size.startsWith('US');
                return (
                  <button
                    key={size}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelectedSize(size)}
                    className={`${
                      isShoeSize
                        ? 'px-1.5 sm:px-2.5 h-[22px] sm:h-7'
                        : 'w-[21px] h-[21px] sm:w-7 sm:h-7'
                    } rounded-full text-[8px] sm:text-[10px] font-mono font-medium whitespace-nowrap transition-colors border shrink-0 ${
                      isSelected
                        ? 'bg-ochre border-ochre text-white font-bold'
                        : 'bg-stone-surface border-stone-line text-stone-ink hover:border-stone-ink'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Price + Primary CTA Bar */}
        <div className="max-w-[1160px] mx-auto px-3 sm:px-6 py-3 flex items-center gap-3 sm:gap-4">
          <div className="shrink-0">
            <span className="font-sans font-semibold text-2xl sm:text-[28px] leading-none tabular-lot text-stone-ink">
              ${product.price}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onAddToCart(product, selectedSize, selectedColor)}
            className="flex-1 h-11 bg-ochre hover:bg-ochre-hover text-white text-[11px] sm:text-xs font-mono font-semibold uppercase tracking-[0.2em] transition-colors flex items-center justify-center gap-2 rounded-[2px]"
          >
            <span>ADD TO BAG</span>
            <Plus className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Full-Bleed Category Plinth Strips (Comp-3 Signature Navigation Bands) */}
      <div className="border-t border-stone-line divide-y divide-stone-line bg-stone-slab">
        {[
          {
            key: 'hoodie' as const,
            label: 'HOODIES',
            image: '/assets/plates/band-hoodies-image.png',
            alt: 'Heavyweight 500GSM pigment-washed hoodie seam detail',
          },
          {
            key: 'tee' as const,
            label: 'TEES',
            image: '/assets/plates/band-tees-image.png',
            alt: 'Heavyweight pigment-dyed crew tee collar detail',
          },
          {
            key: 'kicks' as const,
            label: 'KICKS',
            image: '/assets/plates/band-kicks-image.png',
            alt: 'Distressed black suede vulcanized skate sneaker profile',
          },
          {
            key: 'accessory' as const,
            label: 'ACCESSORIES',
            image: '/assets/plates/band-accessories-image.webp',
            alt: '18oz duck canvas tote, ribbed fisherman beanie, and sage crosshair cap',
          },
        ].map((band) => (
          <button
            key={band.key}
            type="button"
            onClick={() => {
              onSelectCategoryJump(band.key);
              document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="relative w-full h-14 sm:h-[72px] overflow-hidden group text-left block"
            aria-label={`Browse ${band.label} catalog`}
          >
            <img
              src={band.image}
              alt={band.alt}
              loading="eager"
              decoding="async"
              width={1470}
              height={294}
              className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.02] dark:brightness-[0.42] dark:contrast-110"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-stone-ground/90 via-transparent via-45% to-stone-ground/85"
            />
            <div className="relative z-10 max-w-[1160px] mx-auto px-4 sm:px-6 h-full flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-mono font-semibold uppercase tracking-[0.2em] text-stone-ink group-hover:text-ochre transition-colors">
                {band.label}
              </span>
              <ArrowRight
                className="w-4 h-4 text-stone-ink group-hover:text-ochre transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </div>
          </button>
        ))}
      </div>

      {/* Spotlight Silhouette Switcher */}
      {spotlightItems.length > 1 && (
        <div className="border-t border-stone-line bg-stone-ground">
          <div className="max-w-[1160px] mx-auto px-3 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto">
            <span className="text-[9px] font-mono uppercase tracking-[0.16em] text-stone-muted shrink-0 mr-1">
              LOTS
            </span>
            {spotlightItems.map((item, idx) => {
              const isActive = item.id === product.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSpotlight(item)}
                  className={`shrink-0 px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.12em] border transition-colors ${
                    isActive
                      ? 'border-ochre text-ochre bg-stone-slab font-bold'
                      : 'border-stone-line text-stone-muted hover:text-stone-ink bg-transparent'
                  }`}
                >
                  {item.lot} · {item.name.split(' ')[0]}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
