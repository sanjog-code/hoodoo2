import React from 'react';

interface LookbookItem {
  id: string;
  lot: string;
  title: string;
  caption: string;
  image: string;
  alt: string;
  category: 'hoodie' | 'tee' | 'kicks' | 'accessory';
}

interface EditorialLookbookProps {
  onSelectCategory?: (category: 'hoodie' | 'tee' | 'kicks' | 'accessory') => void;
}

const LOOKBOOK_ITEMS: LookbookItem[] = [
  {
    id: 'lb-1',
    lot: 'STUDY 01',
    title: 'Vernon Dye-House Rack',
    caption: 'Small-batch pigment washed 500GSM fleece in asphalt, raw bone, cocoa, sage, and rust.',
    image: '/assets/editorial_graded/lookbook_01.webp',
    alt: 'Five heavyweight pigment-dyed hoodies on an industrial steel rack in sunlit Vernon concrete warehouse',
    category: 'hoodie',
  },
  {
    id: 'lb-2',
    lot: 'STUDY 02',
    title: 'Loopback Fleece & Shears',
    caption: 'Raw double-needle coverstitching and heavy brass hardware resting on unsealed limestone.',
    image: '/assets/editorial_graded/lookbook_02.webp',
    alt: 'Macro study of folded heavyweight charcoal and natural loopback cotton fleece with metal shears on limestone',
    category: 'hoodie',
  },
  {
    id: 'lb-3',
    lot: 'STUDY 03',
    title: 'East LA Dock Drape',
    caption: 'Boxy drop-shoulder silhouette structured to hold shape cleanly off the collar.',
    image: '/assets/editorial_graded/lookbook_03.webp',
    alt: 'Oversized washed-asphalt heavyweight pullover hoodie worn outdoors against sun-washed East LA loading doors',
    category: 'tee',
  },
  {
    id: 'lb-4',
    lot: 'STUDY 04',
    title: 'Venice Concrete Kicks',
    caption: 'Distressed matte black suede uppers vulcanized onto dual-density gum foxing.',
    image: '/assets/editorial_graded/lookbook_04.webp',
    alt: 'Distressed black suede vulcanized skate sneakers on pale sunlit Venice concrete steps',
    category: 'kicks',
  },
  {
    id: 'lb-5',
    lot: 'STUDY 05',
    title: 'Accessories on Limestone',
    caption: '18oz duck canvas tote, wool-cotton dock beanie, and crosshair-stamped sage twill cap.',
    image: '/assets/editorial_graded/lookbook_05.webp',
    alt: 'HOODOO 18oz canvas tote bag, ribbed dock beanie, and washed sage crosshair cap arranged on warm limestone',
    category: 'accessory',
  },
];

export const EditorialLookbook: React.FC<EditorialLookbookProps> = ({ onSelectCategory }) => {
  return (
    <section
      className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20 border-t border-stone-line"
      aria-label="Concrete Dye-House Field Archive"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8">
        <div>
          <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-[-0.02em] text-stone-ink leading-none">
            THE CONCRETE ARCHIVE
          </h2>
          <p className="mt-2 text-sm text-stone-muted max-w-lg">
            Daylight studies from Vernon to Venice Beach. Unfiltered fabric structure, wash patina, and sole compound.
          </p>
        </div>
        <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-stone-muted">
          LOS ANGELES • 34°01&apos;N
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border-l border-t border-stone-line">
        {LOOKBOOK_ITEMS.map((item) => (
          <article
            key={item.id}
            className="border-r border-b border-stone-line bg-stone-ground flex flex-col justify-between"
          >
            <button
              type="button"
              onClick={() => {
                onSelectCategory?.(item.category);
                document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="group text-left focus-visible:ring-2 focus-visible:ring-ochre flex-1 flex flex-col"
            >
              <div className="aspect-[4/5] w-full overflow-hidden bg-stone-slab">
                <img
                  src={item.image}
                  alt={item.alt}
                  loading="eager"
                  decoding="sync"
                  width={880}
                  height={1100}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>

              <div className="p-4 space-y-1.5 border-t border-stone-line">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-xl font-bold uppercase tracking-tight text-stone-ink group-hover:text-ochre transition-colors">
                    {item.title}
                  </h3>
                  <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-ochre font-semibold shrink-0">
                    {item.lot}
                  </span>
                </div>
                <p className="text-xs text-stone-muted leading-relaxed">
                  {item.caption}
                </p>
              </div>
            </button>
          </article>
        ))}
      </div>
    </section>
  );
};
