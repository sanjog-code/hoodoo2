# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Mobile-first impulse streetwear shoppers browsing featured silhouettes, comparing colorway swatches, inspecting garment front/back views, and moving cleanly through quick-add to cart and checkout. Secondary buyers explore the 16-piece catalog and launch the interactive 3D Studio modal before purchasing.

## Product Purpose
HOODOO is an independent Los Angeles heavyweight streetwear atelier e-commerce storefront selling signature 500GSM fleece hoodies, graphic/heavy tees, and vulcanized/technical kicks. Success means earning immediate visual authority on the first viewport (mobile-first), presenting crystal-clear visual hierarchy instead of dense dark card clutter, rendering product imagery instantaneously, and converting impulse browsers into bag additions cleanly.

## Positioning
Custom Los Angeles heavyweight atelier craft paired with live interactive Three.js `.glb` 3D garment inspection across every product SKU, rather than flat static POD merch drops.

## Operating Context
Shoppers arrive primarily on mobile viewports expecting effortless thumb-friendly colorway swatch switching, front/back view toggling, size picking, category filtering (`ALL`, `HOODIES`, `TEES`, `KICKS`), quick-add to a persistent cart drawer (`hoodoo_cart` localStorage), and an optional 3D Studio modal inspection (`GLTFLoader` + `DRACOLoader`).

## Capabilities and Constraints
- Existing 16-piece catalog (`CATALOG_PRODUCTS`: 5 hoodies, 6 tees, 5 kicks) plus `FEATURED_HERO` and 3 `THUMBNAIL_PRODUCTS` spotlight pieces, each with 3 colorway swatches (front + back views) and a `.glb` 3D model under `/assets/models/`.
- Interactive Three.js 3D Studio modal (`ThreeDStudioModal.tsx`), persistent cart drawer (`CartDrawer.tsx`), checkout modal (`CheckoutModal.tsx`), About / Policy / Cookie Policy pages.
- Critical replacement constraint: replace haloed, jagged, or glitched cutout images (such as white/green fringe cutouts and corner artifacts) and mismatched lookbook stock photography with clean, cohesive studio & editorial assets sized and served for fast mobile-first rendering (no 48MB raw PNG bloat or eager preload floods).

## Brand Commitments
- Name: **HOODOO** (`LOS ANGELES • ATELIER`)
- Custom gothic SVG wordmark (`HoodooLogo.tsx`)
- Real LA streetwear domain grounding (500GSM heavyweight fleece, garment-dyed pigment washes, vulcanized footwear) without synthetic AI-slop clichés, neon-green accents, or competing header widget clutter.

## Evidence on Hand
- Codebase in `c:\Users\sanjo\Downloads\portfolio` (`React 18.3.1`, `Vite 6.0.5`, `Tailwind CSS 3.4.17`, `Three.js 0.187.0`).
- Existing 3D `.glb` assets in `public/assets/models/` and Draco decoders in `public/draco/`.
- Existing garment shots in `public/assets/collection/` (currently suffering from halo/cutout defects and duplicate unreferenced `.png` bloat) and `public/assets/editorial_graded/` (mismatched stock photography to replace).

## Product Principles
1. Mobile-first clarity: clear visual hierarchy, deliberate breathing room, and effortless thumb ergonomics on `390px` before scaling up.
2. Authentic garment photography over cheap cutouts: studio and editorial imagery must share one coherent surface and lighting world with zero matte halos.
3. Performance as craft: fast LCP and crisp WebP/AVIF delivery without blocking preloads or redundant asset weight.
4. Focused conversion flow: one clear primary hero/spotlight, clean catalog scanning, and direct path to bag/checkout or 3D inspection.
