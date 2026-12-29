import { useState, useEffect, lazy, Suspense } from 'react';
import {
  FEATURED_HERO,
  THUMBNAIL_PRODUCTS,
  CATALOG_PRODUCTS,
} from './data/products';
import type { Product, ProductCategory, CartItem } from './types';
import { Header } from './components/Header';
import { HeroSpotlight } from './components/HeroSpotlight';
import { CatalogGrid } from './components/CatalogGrid';
import { BrandIdentitySection } from './components/BrandIdentitySection';
import { EditorialLookbook } from './components/EditorialLookbook';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { CookieBanner } from './components/CookieBanner';
import { Footer } from './components/Footer';
import { Toast } from './components/Toast';
import { AboutPage } from './pages/AboutPage';
import { PolicyPage } from './pages/PolicyPage';
import { CookiePolicyPage } from './pages/CookiePolicyPage';

const ThreeDStudioModal = lazy(() =>
  import('./components/ThreeDStudioModal').then((m) => ({ default: m.ThreeDStudioModal }))
);

export function App() {
  const [activePage, setActivePage] = useState<'home' | 'about' | 'policy' | 'cookie-policy'>('home');
  const [selectedProduct, setSelectedProduct] = useState<Product>(FEATURED_HERO);
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('all');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('hoodoo_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('hoodoo_cart');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Drop stale v1/v2 opaque cart items so every bag thumbnail uses transparent cutouts_v2
          const valid = parsed.filter(
            (item: CartItem) =>
              item?.product?.lot &&
              typeof item.product.image === 'string' &&
              item.product.image.includes('/assets/cutouts_v2/')
          );
          if (valid.length > 0) return valid;
        }
      }
      return [
        {
          product: FEATURED_HERO,
          selectedSize: 'L',
          selectedColor: FEATURED_HERO.swatches?.[0]?.name || 'Asphalt',
          quantity: 1,
        },
      ];
    } catch {
      return [
        {
          product: FEATURED_HERO,
          selectedSize: 'L',
          selectedColor: FEATURED_HERO.swatches?.[0]?.name || 'Asphalt',
          quantity: 1,
        },
      ];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [studioState, setStudioState] = useState<{
    isOpen: boolean;
    product: Product;
    color?: string;
  }>({
    isOpen: false,
    product: FEATURED_HERO,
    color: 'Asphalt',
  });
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
      try {
        localStorage.setItem('hoodoo_theme', 'dark');
      } catch {}
    } else {
      root.classList.remove('dark');
      try {
        localStorage.setItem('hoodoo_theme', 'light');
      } catch {}
    }
  }, [isDarkMode]);

  useEffect(() => {
    try {
      localStorage.setItem('hoodoo_cart', JSON.stringify(cart));
    } catch {}
  }, [cart]);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3500);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const handleAddToCart = (product: Product, size: string, color: string) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (item) =>
          item.product.id === product.id &&
          item.selectedSize === size &&
          item.selectedColor === color
      );
      if (idx > -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...prev, { product, selectedSize: size, selectedColor: color, quantity: 1 }];
    });
    setToastMessage(`Added ${product.name} (${size})`);
  };

  const handleUpdateQty = (index: number, newQty: number) => {
    if (newQty <= 0) {
      handleRemoveItem(index);
      return;
    }
    setCart((prev) => prev.map((item, i) => (i === index ? { ...item, quantity: newQty } : item)));
  };

  const handleRemoveItem = (index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const handleNavigate = (page: 'home' | 'about' | 'policy' | 'cookie-policy') => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategory = (cat: ProductCategory) => {
    setSelectedCategory(cat);
    if (activePage !== 'home') {
      setActivePage('home');
    }
  };

  const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0);
  const spotlightList = [
    FEATURED_HERO,
    ...THUMBNAIL_PRODUCTS.filter((p) => p.id !== FEATURED_HERO.id),
  ];

  return (
    <div className="min-h-screen bg-stone-ground text-stone-ink font-sans flex flex-col">
      <Header
        cartCount={totalItems}
        onOpenCart={() => {
          setToastMessage(null);
          setIsCartOpen(true);
        }}
        onNavigate={handleNavigate}
        onOpenStudio={() => setStudioState({ isOpen: true, product: selectedProduct })}
        activePage={activePage}
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode((d) => !d)}
      />

      <main className="flex-1">
        {activePage === 'home' && (
          <>
            <HeroSpotlight
              product={selectedProduct}
              onAddToCart={handleAddToCart}
              onOpenStudio={(prod, col) =>
                setStudioState({ isOpen: true, product: prod, color: col })
              }
              onSelectCategoryJump={(cat) => setSelectedCategory(cat)}
              spotlightItems={spotlightList}
              onSelectSpotlight={setSelectedProduct}
            />

            <CatalogGrid
              products={CATALOG_PRODUCTS}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              onAddToCart={handleAddToCart}
              onOpenStudio={(prod, col) =>
                setStudioState({ isOpen: true, product: prod, color: col })
              }
              onSelectSpotlight={setSelectedProduct}
            />

            <BrandIdentitySection />

            <EditorialLookbook onSelectCategory={(cat) => setSelectedCategory(cat)} />
          </>
        )}

        {activePage === 'about' && (
          <AboutPage onBackToCatalog={() => handleNavigate('home')} />
        )}

        {activePage === 'policy' && (
          <PolicyPage
            onBackToCatalog={() => handleNavigate('home')}
            onNavigateToCookiePolicy={() => handleNavigate('cookie-policy')}
          />
        )}

        {activePage === 'cookie-policy' && (
          <CookiePolicyPage onBackToCatalog={() => handleNavigate('home')} />
        )}
      </main>

      <Footer onNavigate={handleNavigate} onSelectCategory={handleSelectCategory} />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cart}
        onUpdateQuantity={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onProceedCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        cartItems={cart}
        onOrderComplete={handleClearCart}
      />

      {studioState.isOpen && (
        <Suspense fallback={null}>
          <ThreeDStudioModal
            isOpen={studioState.isOpen}
            onClose={() => setStudioState((s) => ({ ...s, isOpen: false }))}
            initialProduct={studioState.product}
            initialColor={studioState.color}
          />
        </Suspense>
      )}

      <Toast
        message={toastMessage}
        onOpenCart={() => {
          setToastMessage(null);
          setIsCartOpen(true);
        }}
      />
      <CookieBanner onNavigateToCookiePolicy={() => handleNavigate('cookie-policy')} />
    </div>
  );
}
export default App;
