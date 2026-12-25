import React from 'react';
import { CheckCircle2, ShoppingBag } from 'lucide-react';

interface ToastProps {
  message: string | null;
  onOpenCart: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, onOpenCart }) => {
  if (!message) return null;

  return (
    <div className="fixed bottom-4 right-4 z-30" role="status" aria-live="polite">
      <div className="bg-stone-ink text-stone-ground px-4 py-3 border border-stone-line shadow-lg flex items-center gap-3">
        <CheckCircle2 className="w-4 h-4 text-ochre shrink-0" aria-hidden="true" />
        <span className="text-[11px] font-mono font-medium uppercase tracking-wider">{message}</span>
        <button
          type="button"
          onClick={onOpenCart}
          className="ml-2 text-[11px] font-mono font-bold underline underline-offset-2 flex items-center gap-1 hover:text-ochre transition-colors"
          aria-label="Open shopping bag"
        >
          <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" /> Bag
        </button>
      </div>
    </div>
  );
};
