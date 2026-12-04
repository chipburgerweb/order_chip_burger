import { useEffect, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import type { MenuItem } from '../types';
import { formatIDR, formatShortPrice } from '../data/menu';

interface ItemDetailModalProps {
  item: MenuItem | null;
  currentQtyInCart: number;
  storeOpen: boolean;
  onClose: () => void;
  onAddToCart: (item: MenuItem, qty: number, note: string) => void;
}

export function ItemDetailModal({
  item,
  currentQtyInCart,
  storeOpen,
  onClose,
  onAddToCart,
}: ItemDetailModalProps) {
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (item) {
      setQty(1);
      setNote('');
    }
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [item, onClose]);

  if (!item) return null;

  const remainingAllowed = Math.max(0, item.stock - currentQtyInCart);
  const canOrder = remainingAllowed > 0 && storeOpen;

  const handleConfirm = () => {
    if (!canOrder) return;
    const clampedQty = Math.min(Math.max(1, qty), remainingAllowed);
    onAddToCart(item, clampedQty, note.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#581414]/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-detail-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FFFFFF] rounded-2xl border border-[#581414]/15 overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-1.5 w-full bg-gradient-to-r from-[#7A1C1C] via-[#D49A2A] to-[#7A1C1C]" />

        <div className="p-6 space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#581414]/10">
            <div>
              <p className="text-xs font-semibold text-[#D49A2A] tabular-nums">
                Menu {item.code} · Sisa Stok {item.stock} porsi
              </p>
              <h2
                id="item-detail-title"
                className="font-sans text-xl font-extrabold uppercase text-[#581414] mt-1 leading-tight"
              >
                {item.name}
              </h2>
              <p className="mt-1 text-base font-extrabold text-[#D49A2A] tabular-nums">
                {formatShortPrice(item.price)} · {formatIDR(item.price)}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#581414]/60 hover:text-[#7A1C1C] hover:bg-[#FAF6F0] transition-colors shrink-0"
              aria-label="Tutup detail menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Ingredients */}
          <div>
            <p className="text-xs font-bold text-[#581414] mb-1.5">Komposisi Resmi</p>
            <p className="text-sm leading-relaxed text-[#581414]/80">
              {item.ingredients.join(', ')}
            </p>
          </div>

          {/* Kitchen Note */}
          <div>
            <label
              htmlFor="item-note-input"
              className="block text-xs font-bold text-[#581414] mb-1.5"
            >
              Catatan Dapur (Opsional)
            </label>
            <input
              id="item-note-input"
              type="text"
              maxLength={120}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Tanpa acar, tanpa bawang, saus dipisah"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF6F0] border border-[#581414]/20 text-xs font-medium text-[#581414] placeholder:text-[#581414]/40 focus:outline-none focus:border-[#7A1C1C]"
            />
          </div>

          {remainingAllowed === 0 && item.stock > 0 && (
            <p className="text-xs font-semibold text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3 py-2">
              Jumlah item ini di keranjang sudah mencapai batas sisa stok ({item.stock} porsi).
            </p>
          )}

          {/* Quantity & Confirm */}
          <div className="pt-4 border-t border-[#581414]/10 flex items-center gap-3">
            <div className="inline-flex items-center gap-1 rounded-lg border border-[#7A1C1C]/20 bg-[#FAF6F0] p-1">
              <button
                type="button"
                disabled={!canOrder || qty <= 1}
                onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                className="w-8 h-8 rounded-md flex items-center justify-center text-[#7A1C1C] hover:bg-[#7A1C1C]/10 disabled:opacity-40 transition-colors"
                aria-label="Kurangi jumlah"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-7 text-center text-sm font-extrabold text-[#581414] tabular-nums">
                {canOrder ? qty : 0}
              </span>
              <button
                type="button"
                disabled={!canOrder || qty >= remainingAllowed}
                onClick={() => setQty((prev) => Math.min(remainingAllowed, prev + 1))}
                className="w-8 h-8 rounded-md flex items-center justify-center text-[#7A1C1C] hover:bg-[#7A1C1C]/10 disabled:opacity-40 transition-colors"
                aria-label="Tambah jumlah"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              disabled={!canOrder}
              onClick={handleConfirm}
              className="flex-1 py-2.5 px-4 rounded-lg bg-[#7A1C1C] hover:bg-[#581414] disabled:bg-[#581414]/25 disabled:cursor-not-allowed text-[#FFFFFF] text-xs font-bold transition-colors whitespace-nowrap tabular-nums"
            >
              {item.stock <= 0
                ? 'Stok Habis'
                : !storeOpen
                  ? 'Toko Sedang Tutup'
                  : remainingAllowed === 0
                    ? 'Batas Stok Tercapai'
                    : `Tambah · ${formatIDR(item.price * qty)}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
