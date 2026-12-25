---
name: HOODOO Atelier
description: Los Angeles 500GSM heavyweight streetwear storefront built around Concrete Dye-House specimen lots and sun-bleached limestone surfaces.
colors:
  primary: "#b54a28"
  primary-hover: "#9b3d1f"
  neutral-ground: "#eceae4"
  neutral-slab: "#e3e0d8"
  neutral-surface: "#f5f3ee"
  neutral-hairline: "#d4cfc4"
  neutral-ink: "#141413"
  neutral-muted: "#57544d"
  kiln-ground: "#161513"
  kiln-slab: "#1e1c19"
  kiln-hairline: "#34312b"
  kiln-ink: "#efece6"
typography:
  display:
    fontFamily: "\"Barlow Condensed\", sans-serif"
    fontSize: "clamp(5.25rem, 27.5vw, 13.5rem)"
    fontWeight: 800
    lineHeight: 0.8
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "\"Barlow Condensed\", sans-serif"
    fontSize: "3rem"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.02em"
  title:
    fontFamily: "\"Barlow Condensed\", sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.01em"
  body:
    fontFamily: "\"Public Sans\", system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  label:
    fontFamily: "\"Chivo Mono\", ui-monospace, monospace"
    fontSize: "0.6875rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.14em"
rounded:
  none: "0px"
  subtle: "2px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#ffffff"
    rounded: "{rounded.subtle}"
    padding: "0 24px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-bag-compact:
    backgroundColor: "{colors.primary}"
    textColor: "#ffffff"
    rounded: "{rounded.subtle}"
    padding: "6px 10px"
  chip-size:
    backgroundColor: "{colors.neutral-surface}"
    textColor: "{colors.neutral-ink}"
    rounded: "{rounded.full}"
    size: "28px"
  chip-size-active:
    backgroundColor: "{colors.primary}"
    textColor: "#ffffff"
    rounded: "{rounded.full}"
---

# Design System: HOODOO Atelier

## Overview

**Creative North Star: "The Concrete Dye-House Lot Sheet"**

HOODOO frames Los Angeles heavyweight streetwear garments as physical lot specimens resting on sunlit limestone plinths rather than isolated dark-mode cutouts or neon-trimmed e-commerce tiles. Every layout structural boundary is carried by `1px` architectural hairlines (`#d4cfc4` in daylight limestone, `#34312b` in optional kiln dark mode), eliminating drop-shadow card soup and decorative pill noise so fabric drape, pigment variation, and garment construction take first hierarchy on mobile (`390px`) through desktop (`1440px`).

The visual world refuses synthetic chrome gradients, soft glassmorphism blurs, and dense technical buzzword badges. Contrast is anchored between deep carbon pigment ink (`#141413`) and sun-bleached mineral stone (`#eceae4`), punctuated strictly by oxidized rust-ochre (`#b54a28`) for active inspection tabs, locked size selections, and direct bag actions.

**Key Characteristics:**
- Daylight-first sun-bleached limestone surfaces layered with seamless raking-light wall masonry (`#eceae4` / `#e3e0d8`).
- Single-accent oxidized rust-ochre conversion discipline (`#b54a28`) reserved strictly for interactive state lock and primary actions.
- Compressed industrial display headings (`Barlow Condensed` 800) paired with pragmatic sans UI copy (`Public Sans`) and tabular lot codes (`Chivo Mono`).
- Continuous `1px` hairline ledger grids connecting catalog cards, category jumps, drawers, and archive studies.

## Colors

Sun-bleached concrete limestone neutrals carry 90%+ of the viewport surface area, letting pigment-dyed black, bone, cocoa, and indigo garments hold full tonal depth without vignette halos.

### Primary
- **Oxidized Rust-Ochre** (`#b54a28` / `rgb(181 74 40)`): Primary conversion buttons (`ADD TO BAG +`, `+ BAG`, `PROCEED TO CHECKOUT`), active specimen view underline (`FRONT` / `BACK`), selected size pill fill, free-shipping progress bar, and archive study tags. Hover shifts cleanly to **Deep Kiln Ochre** (`#9b3d1f`).

### Neutral
- **Sun-Bleached Limestone Ground** (`#eceae4`): Primary page ground, sticky header backdrop, and hero control dock surface.
- **Poured Concrete Slab** (`#e3e0d8`): Recessed garment specimen wells inside catalog cells, footer band, and cart progress bar track.
- **Chalk Stone Surface** (`#f5f3ee`): Unselected size pills, quantity controls, and checkout form input wells.
- **Stone Hairline Rule** (`#d4cfc4`): Structural `1px` horizontal and vertical dividers spanning header, dock separators, catalog grid borders, and footer.
- **Pigment Carbon Ink** (`#141413`): Primary headings, body copy, tabular prices, and centered gothic `HOODOO` SVG wordmark.
- **Weathered Cement Ink** (`#57544d`): Secondary product metadata, unselected view tabs, labels, and policy captions (`>5.2:1` contrast against `#eceae4`).
- **Smoked Kiln Dark Tokens** (`#161513` ground, `#1e1c19` slab, `#34312b` hairline, `#efece6` ink): Optional night lighting mode toggled via the header `DARK` / `LIGHT` switch, pairing `rgb(<channel> / <alpha-value>)` custom properties for seamless alpha utilities.

### Named Rules
**The Rare Ochre Rule.** Oxidized rust-ochre (`#b54a28`) appears exclusively on active interactive states and primary purchase CTAs; backgrounds, borders, and headlines stay neutral stone and carbon ink.
**The Channel-Alpha Rule.** Every color CSS custom property stores space-separated RGB channels alongside its hex reference (`--hairline-rgb: 212 207 196`), ensuring Tailwind opacity modifiers resolve cleanly across both light and dark modes without emitting broken white hairlines.

## Typography

**Display Font:** `Barlow Condensed` (self-hosted WOFF2 weights 600, 700, 800; fallback `sans-serif`)
**Body Font:** `Public Sans` (self-hosted WOFF2 weights 400, 500, 600, 700; fallback `system-ui, sans-serif`)
**Label / Lot Mono Font:** `Chivo Mono` (self-hosted WOFF2 weights 400, 500, 700; fallback `monospace`)

**Character:** Heavy compressed athletic-industrial poster headlines meet dry, tabular garment-ticket measurements. Negative tracking stops at `-0.02em` on display scales so tight blocks remain unmistakable on small mobile screens.

### Hierarchy
- **Display** (`800`, `clamp(5.25rem, 27.5vw, 13.5rem)`, line-height `0.80`): Wall-stamped hero garment weight (`500GSM`, `320GSM`, `VULC 01`) behind the flagship silhouette.
- **Headline** (`800`, `2.25rem–3.75rem`, line-height `0.95`): Section headers (`ATELIER SPECIMEN INDEX`, `THE CONCRETE ARCHIVE`) and subpage titles.
- **Title** (`700`, `1rem–1.25rem`, line-height `1.05`): Product names inside catalog cells (`CatalogGrid`) and drawer headers; unwrapped cleanly on 2-column mobile grids.
- **Body** (`400–500`, `0.875rem–1rem`, line-height `1.5`): Descriptions, policy clauses, and archive notes.
- **Label** (`600`, `0.625rem–0.75rem`, tracking `0.12em–0.20em`, uppercase `Chivo Mono`): Tabular lot IDs (`LOT 01`–`LOT 20`), prices (`$195`), bag counters (`BAG (1)`), and control strip tabs.

## Layout

Mobile-first single-column storefront (`320px–639px`) structured around full-bleed `1px` ruled bands, expanding into `1160px` centered hero containment and `1440px` 4-column specimen ledgers (`grid-cols-2 lg:grid-cols-4 border-l border-stone-line`). Every section opens cleanly at full visibility without stagger animations hiding above-the-fold controls.

## Elevation & Depth

**Flat-by-default tonal separation.** UI containers carry zero box-shadow cards or rounded card elevation stacks. Hierarchy comes cleanly from subtle value steps (`#eceae4` ground vs `#e3e0d8` specimen wells) and crisp `1px solid` rules (`#d4cfc4`), reserving subtle directional shadows strictly for physical garment cutouts resting on stone (`drop-shadow-[12px_14px_18px_rgba(20,20,19,0.28)]`) and slide-over overlays (`CartDrawer`, `CheckoutModal`).

## Shapes

- **Architectural Rectangles (`0px–2px` radius):** Ledger cells, primary `ADD TO BAG +` bar, header bar, bag drawer, inputs, and checkout modal share crisp square or `2px` architectural corners.
- **Tactile Circular Discs (`9999px` radius):** Reserved exclusively for physical garment colorway dye swatches and circular garment size selector chips (`M`, `L`, `XL`, `XXL`).

## Components

Tactile flat controls grounded inside hairline dividers.

### Buttons
- **Shape:** Subtle architectural (`2px`) for `ADD TO BAG +` (`44px` height) and compact `+ BAG` cell CTAs (`6px 10px` padding).
- **Primary:** Solid `#b54a28` (`ochre`) with crisp `#ffffff` uppercase `Chivo Mono` label; hover transitions to `#9b3d1f`, active focus ring renders `2px solid #b54a28` offset `2px`.

### Chips
- **Pigment Swatch Disc:** `16px–24px` circle filled with garment dye hex (`border border-stone-line`); active selection adds `ring-2 ring-stone-ink ring-offset-2`.
- **Size Pill:** `21px` (`<640px`) to `28px` circle in `Chivo Mono`; selected state flips to solid `#b54a28` with `#ffffff` text.

### Specimen Ledger Cards
- **Border & Surface:** `border-r border-b border-stone-line` on `bg-stone-ground`, specimen tray `aspect-[4/5] bg-stone-slab/65` holding padded `object-contain` zero-halo WebP imagery (`loading="eager"`).
- **Content:** Lot ID + subtle `3D` modal button at top, crisp unwrapped `Barlow Condensed` title + tabular price below tray, pigment swatch strip + `+ BAG` button aligned at bottom.

### Navigation & Horizon Control Dock
- **Header:** Sticky `56px` bar (`bg-stone-ground/95 border-b border-stone-line`) pairing left LA origin stack + desktop links (`Catalog`, `Atelier`, `Care`), centered carbon SVG `HoodooLogo`, and right `DARK`/`LIGHT` toggle + `BAG (n)`.
- **Specimen Control Dock:** Single `12`-column horizontal grid (`FRONT / BACK / 3D` | `PIGMENT` | `SIZE`) separated by vertical `1px` stone rules (`border-r border-stone-line`), pinned above full-width `$195 | ADD TO BAG +` and three full-bleed stone category plinth strips (`HOODIES →`, `TEES →`, `KICKS →`).

## Do's and Don'ts

### Do:
- **Do** keep all product cutouts zero-halo on `#e3e0d8` limestone wells with natural directional raking shadow.
- **Do** self-host every WOFF2 font in `/fonts/` (`atelier-fonts.css`) with zero external font stylesheets.
- **Do** express theme colors via space-separated RGB CSS variables (`--ground-rgb`, `--hairline-rgb`) so opacity utilities stay intact in dark mode.
- **Do** allow product titles inside 2-column mobile catalog cells to wrap cleanly rather than truncating with ellipses.

### Don't:
- **Don't** place eyebrow kickers above section or card headings (keep lot identifiers inline with or below titles).
- **Don't** add drop-shadow rounded boxes, glowing borders, pill clusters, or floating cookie overlays over first-viewport controls.
- **Don't** use gradient fills or blur filters on the primary gothic `HOODOO` SVG wordmark.
- **Don't** re-enable mirrored square tile textures across wide hero walls; use seamless asymmetrical limestone backdrops (`limestone-wall.webp`).
