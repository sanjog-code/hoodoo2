import React, { useState, useEffect } from 'react';
import type { CartItem } from '../types';
import { X, Trash2, Plus, Minus, ArrowRight, ShieldCheck, Tag } from 'lucide-react';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onUpdateQuantity: (index: number, newQty: number) => void;
  onRemoveItem: (index: number) => void;
  onProceedCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onProceedCheckout,
}) => {
  const [promoCode, setPromoCode] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState<number>(0);
  const [promoError, setPromoError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const rawSubtotal = cartItems.reduce(
    (acc, item) => acc + item.product.price * item.quantity,
    0
  );

  const discountAmount = (rawSubtotal * appliedDiscount) / 100;
  const subtotal = Math.max(0, rawSubtotal - discountAmount);
  const freeShippingThreshold = 200;
  const freeShippingMet = subtotal >= freeShippingThreshold;
  const amountToFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const shippingProgress = Math.min(100, (subtotal / freeShippingThreshold) * 100);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = promoCode.trim().toUpperCase();
    if (clean === 'WESTSIDE10') {
      setAppliedDiscount(10);
      setPromoError(null);
    } else if (clean === 'HOODOO20') {
      setAppliedDiscount(20);
      setPromoError(null);
    } else {
      setPromoError('Invalid code. Try WESTSIDE10 for 10% off.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden font-sans"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      <div
        className="absolute inset-0 bg-[#141413]/70 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-8">
        <div className="w-screen max-w-md bg-stone-ground border-l border-stone-line shadow-2xl flex flex-col justify-between text-stone-ink">
          <div className="px-5 py-4 border-b border-stone-line flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h2 id="cart-drawer-title" className="font-display text-2xl font-bold uppercase tracking-tight">
                ATELIER BAG
              </h2>
              <span className="px-2 py-0.5 border border-stone-line bg-stone-slab text-[10px] font-mono font-semibold tabular-lot">
                {cartItems.reduce((acc, i) => acc + i.quantity, 0)} ITEMS
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close bag"
              className="p-2 text-stone-muted hover:text-stone-ink border border-transparent hover:border-stone-line transition-colors"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div className="px-5 py-3 bg-stone-slab border-b border-stone-line">
            <div className="flex items-center justify-between text-[11px] font-mono mb-1.5 font-medium">
              <span>
                {freeShippingMet
                  ? 'Complimentary express courier unlocked'
                  : `Add $${amountToFreeShipping.toFixed(0)} for complimentary shipping`}
              </span>
              <span className="tabular-lot">{shippingProgress.toFixed(0)}%</span>
            </div>
            <div
              className="w-full bg-stone-line h-1 overflow-hidden"
              role="progressbar"
              aria-valuenow={Math.round(shippingProgress)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Free shipping threshold progress"
            >
              <div
                className="bg-ochre h-full transition-all duration-300"
                style={{ width: `${shippingProgress}%` }}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-stone-line">
            {cartItems.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-2">
                <p className="font-display text-2xl font-bold uppercase text-stone-ink">
                  Bag is empty
                </p>
                <p className="text-xs text-stone-muted max-w-xs">
                  Select any heavyweight fleece hoodie, pigment tee, or vulcanized kick from the specimen index.
                </p>
              </div>
            ) : (
              cartItems.map((item, idx) => (
                <div
                  key={`${item.product.id}-${item.selectedSize}-${item.selectedColor}-${idx}`}
                  className="flex gap-4 p-4 items-center bg-stone-ground"
                >
                  <div className="w-16 h-20 bg-stone-slab border border-stone-line flex items-center justify-center p-1 shrink-0">
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      className="w-full h-full object-contain"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h4 className="font-display text-lg font-bold uppercase truncate text-stone-ink leading-tight">
                      {item.product.name}
                    </h4>
                    <div className="flex items-center gap-2 text-[11px] font-mono text-stone-muted mt-0.5">
                      <span>{item.selectedColor}</span>
                      <span>/</span>
                      <span>{item.selectedSize}</span>
                      <span>/</span>
                      <span className="tabular-lot text-stone-ink font-semibold">
                        ${item.product.price}
                      </span>
                    </div>

                    <div className="flex items-center justify-between mt-2.5">
                      <div className="inline-flex items-center border border-stone-line bg-stone-surface">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(idx, item.quantity - 1)}
                          aria-label={`Decrease quantity of ${item.product.name}`}
                          className="w-8 h-8 flex items-center justify-center hover:bg-stone-slab text-stone-ink"
                        >
                          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <span
                          className="px-2.5 text-xs font-mono font-semibold tabular-lot text-center min-w-[26px]"
                          aria-label={`Quantity: ${item.quantity}`}
                        >
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(idx, item.quantity + 1)}
                          aria-label={`Increase quantity of ${item.product.name}`}
                          className="w-8 h-8 flex items-center justify-center hover:bg-stone-slab text-stone-ink"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(idx)}
                        aria-label={`Remove ${item.product.name} from bag`}
                        className="p-2 text-stone-muted hover:text-ochre transition-colors"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {cartItems.length > 0 && (
            <div className="p-5 border-t border-stone-line bg-stone-slab space-y-4">
              <form onSubmit={handleApplyPromo} className="space-y-1.5">
                <div className="flex items-stretch border border-stone-line bg-stone-surface">
                  <div className="relative flex-1 flex items-center">
                    <Tag className="w-3.5 h-3.5 ml-3 text-stone-muted shrink-0" aria-hidden="true" />
                    <input
                      type="text"
                      placeholder="PROMO CODE (WESTSIDE10)"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value)}
                      aria-label="Promo code"
                      className="w-full px-2.5 py-2 text-[11px] font-mono uppercase bg-transparent text-stone-ink placeholder:text-stone-muted focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 bg-stone-ink text-stone-ground text-[11px] font-mono font-semibold uppercase tracking-[0.14em] hover:opacity-90"
                  >
                    APPLY
                  </button>
                </div>
                {promoError && (
                  <p className="text-[11px] text-ochre font-mono" role="alert">
                    {promoError}
                  </p>
                )}
                {appliedDiscount > 0 && (
                  <p className="text-[11px] text-stone-ink font-mono font-semibold" role="status">
                    {appliedDiscount}% code applied (-${discountAmount.toFixed(2)})
                  </p>
                )}
              </form>

              <div className="space-y-1.5 text-xs font-mono">
                <div className="flex justify-between text-stone-muted">
                  <span>Subtotal</span>
                  <span className="tabular-lot text-stone-ink">${rawSubtotal.toFixed(2)}</span>
                </div>
                {appliedDiscount > 0 && (
                  <div className="flex justify-between text-ochre">
                    <span>Discount ({appliedDiscount}%)</span>
                    <span className="tabular-lot">-${discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-stone-muted">
                  <span>Express Dispatch</span>
                  <span className="tabular-lot text-stone-ink">{freeShippingMet ? 'FREE' : '$15.00'}</span>
                </div>
                <div className="flex justify-between text-base font-sans font-bold pt-2 border-t border-stone-line text-stone-ink">
                  <span>Total</span>
                  <span className="tabular-lot">
                    ${(subtotal + (freeShippingMet ? 0 : 15)).toFixed(2)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onProceedCheckout}
                className="w-full py-3.5 px-4 bg-ochre hover:bg-ochre-hover text-white font-mono font-semibold text-xs uppercase tracking-[0.18em] flex items-center justify-center gap-2 transition-colors"
              >
                <span>PROCEED TO CHECKOUT</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <div className="flex items-center justify-center gap-2 text-[10px] font-mono text-stone-muted">
                <ShieldCheck className="w-3.5 h-3.5 text-ochre" aria-hidden="true" />
                <span>VERNON ATELIER DIRECT DISPATCH</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
