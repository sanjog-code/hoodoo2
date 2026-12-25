import React, { useState, useEffect } from 'react';
import type { CartItem } from '../types';
import { X, CheckCircle2, Lock, CreditCard, ArrowRight } from 'lucide-react';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onOrderComplete: () => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  cartItems,
  onOrderComplete,
}) => {
  const [step, setStep] = useState<'details' | 'success'>('details');
  const [email, setEmail] = useState('client@hoodoo.studio');
  const [name, setName] = useState('Marcus Vance');
  const [address, setAddress] = useState('1042 Crenshaw Blvd, Los Angeles, CA 90019');
  const [cardNumber, setCardNumber] = useState('•••• •••• •••• 4242');
  const [isProcessing, setIsProcessing] = useState(false);
  const [orderId, setOrderId] = useState('');

  const resetAndClose = () => {
    setStep('details');
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') resetAndClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  const total = cartItems.reduce(
    (acc, item) => acc + item.product.price * item.quantity,
    0
  );

  const handlePay = (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      setOrderId(`LA-${Math.floor(100000 + Math.random() * 900000)}`);
      setStep('success');
      onOrderComplete();
    }, 900);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 font-sans"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
    >
      <div
        className="absolute inset-0 bg-[#141413]/80 backdrop-blur-xs"
        onClick={resetAndClose}
        aria-hidden="true"
      />
      <div className="relative w-full max-w-lg bg-stone-ground border border-stone-line shadow-2xl p-6 sm:p-8 max-h-[90vh] overflow-y-auto text-stone-ink">
        <button
          type="button"
          onClick={resetAndClose}
          aria-label="Close checkout modal"
          className="absolute top-4 right-4 p-2 text-stone-muted hover:text-stone-ink transition-colors"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        {step === 'details' ? (
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <Lock className="w-3.5 h-3.5 text-ochre" aria-hidden="true" />
              <span className="text-[10px] font-mono font-semibold tracking-[0.16em] text-ochre uppercase">
                EXPRESS ATELIER DISPATCH
              </span>
            </div>
            <h2 id="checkout-modal-title" className="font-display text-3xl font-extrabold uppercase tracking-tight">
              CONFIRM DISPATCH
            </h2>

            <div className="my-5 p-4 bg-stone-slab border border-stone-line divide-y divide-stone-line">
              {cartItems.map((item, idx) => (
                <div key={idx} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between text-xs gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      className="w-10 h-12 object-contain bg-stone-ground border border-stone-line p-0.5 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-semibold uppercase truncate">{item.product.name}</p>
                      <p className="text-[10px] text-stone-muted font-mono">
                        Qty {item.quantity} · Size {item.selectedSize}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono font-semibold tabular-lot shrink-0">
                    ${item.product.price * item.quantity}
                  </span>
                </div>
              ))}
              <div className="pt-3 flex justify-between font-bold text-sm">
                <span>TOTAL DUE</span>
                <span className="font-mono tabular-lot">${total.toFixed(2)}</span>
              </div>
            </div>

            <form onSubmit={handlePay} className="space-y-3.5 text-xs font-mono">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-muted mb-1">
                  Tracking Email
                </label>
                <input
                  type="email"
                  required
                  aria-required="true"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2.5 bg-stone-surface border border-stone-line text-stone-ink focus:border-ochre outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-muted mb-1">
                  Recipient Name
                </label>
                <input
                  type="text"
                  required
                  aria-required="true"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2.5 bg-stone-surface border border-stone-line text-stone-ink focus:border-ochre outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-muted mb-1">
                  Delivery Address
                </label>
                <input
                  type="text"
                  required
                  aria-required="true"
                  autoComplete="street-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2.5 bg-stone-surface border border-stone-line text-stone-ink focus:border-ochre outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-muted mb-1 flex items-center justify-between">
                  <span>Payment Card</span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-normal">
                    <CreditCard className="w-3 h-3" aria-hidden="true" /> Sandbox Demo
                  </span>
                </label>
                <input
                  type="text"
                  autoComplete="cc-number"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="w-full px-3 py-2.5 bg-stone-surface border border-stone-line text-stone-ink focus:border-ochre outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isProcessing}
                className="w-full mt-3 py-3.5 px-4 bg-ochre hover:bg-ochre-hover text-white font-mono font-semibold text-xs uppercase tracking-[0.16em] flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                {isProcessing ? (
                  <span>PROCESSING DISPATCH...</span>
                ) : (
                  <>
                    <span className="tabular-lot">CONFIRM DISPATCH · ${total.toFixed(2)}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
          </div>
        ) : (
          <div className="text-center py-6 space-y-4">
            <div className="w-14 h-14 border border-ochre/30 bg-stone-slab text-ochre mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
            </div>
            <div>
              <span className="text-[10px] font-mono font-semibold tracking-[0.16em] text-ochre uppercase">
                PARCEL LOGGED
              </span>
              <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight mt-1">
                DISPATCH CONFIRMED
              </h2>
            </div>
            <p className="text-xs text-stone-muted max-w-xs mx-auto leading-relaxed">
              Lot order <strong className="text-stone-ink">{orderId}</strong> is queued for inspection. Tracking details dispatch to <strong className="text-stone-ink">{email}</strong>.
            </p>
            <button
              type="button"
              onClick={resetAndClose}
              className="w-full py-3.5 px-4 bg-ochre hover:bg-ochre-hover text-white font-mono font-semibold text-xs uppercase tracking-[0.16em] transition-colors"
            >
              RETURN TO CATALOG
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
