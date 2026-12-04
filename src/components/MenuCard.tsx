import { Minus, Plus, SlidersHorizontal } from 'lucide-react';
import type { MenuItem } from '../types';
import { formatIDR, formatShortPrice } from '../data/menu';

interface MenuCardProps {
  item: MenuItem;
  qtyInCart: number;
  storeOpen: boolean;
  onAdd: (item: MenuItem) => void;
  onUpdateQty: (menuId: string, delta: number) => void;
  onInspect: (item: MenuItem) => void;
}

export function MenuCard({
  item,
  qtyInCart,
  storeOpen,
  onAdd,
  onUpdateQty,
  onInspect,
}: MenuCardProps) {
  const isSoldOut = item.stock <= 0;
  const reachedStockLimit = qtyInCart >= item.stock;
  const isAddDisabled = isSoldOut || !storeOpen || reachedStockLimit;

  const stockLabel = isSoldOut
    ? 'Habis / Sold Out'
    : item.stock <= 5
      ? `Sisa ${item.stock} porsi`
      : `Tersedia · Stok ${item.stock}`;

  const stockToneClass = isSoldOut
    ? 'text-[#991B1B] bg-[#FEF2F2] border-[#FECACA]'
    : item.stock <= 5
      ? 'text-[#92400E] bg-[#FFFBEB] border-[#FDE68A]'
      : 'text-[#166534] bg-[#F0FDF4] border-[#BBF7D0]';

  return (
    <article
      className={`group relative flex flex-col justify-between bg-[#FFFFFF] rounded-xl border transition-all duration-200 ${
        isSoldOut
          ? 'border-[#581414]/10 opacity-75'
          : 'border-[#581414]/15 hover:border-[#D49A2A] hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(88,20,20,0.08)]'
      }`}
    >
      {/* Thin Top Maroon & Gold Hairline Accent (Minimalist Poster Motif) */}
      <div
        className={`h-1 w-full rounded-t-xl ${
          isSoldOut
            ? 'bg-[#581414]/15'
            : item.isBestSeller
              ? 'bg-gradient-to-r from-[#7A1C1C] via-[#D49A2A] to-[#7A1C1C]'
              : 'bg-[#7A1C1C]/85'
        }`}
        aria-hidden="true"
      />

      <div className="p-5 sm:p-6 flex flex-1 flex-col justify-between gap-5">
        <div>
          {/* Top Row: Menu Index (01-07) + Category Kicker + Stock Status */}
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#581414]/10">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-mono font-semibold text-[#D49A2A] tabular-nums">
                {item.code}
              </span>
              <span className="text-[#581414]/30" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#7A1C1C]">
                {item.isBestSeller
                  ? 'Best Seller'
                  : item.tags.includes('no-salad')
                    ? 'Tanpa Sayur'
                    : item.tags.includes('double-cheese')
                      ? 'Double Cheese'
                      : 'Original Beef'}
              </span>
            </div>

            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap shrink-0 tabular-nums ${stockToneClass}`}
            >
              {stockLabel}
            </span>
          </div>

          {/* Poster-Inspired Title — Hairline Rule — Gold Price Row */}
          <div className="mt-4 flex items-baseline gap-3">
            <h3 className="font-sans text-lg sm:text-xl font-extrabold uppercase tracking-tight text-[#581414] leading-snug">
              {item.name}
            </h3>
            <span
              className="flex-1 min-w-[24px] h-[1.5px] bg-[#581414]/35 self-center"
              aria-hidden="true"
            />
            <span className="font-sans text-xl sm:text-2xl font-black text-[#D49A2A] tabular-nums whitespace-nowrap shrink-0">
              {formatShortPrice(item.price)}
            </span>
          </div>

          {/* Composition List */}
          <div className="mt-3">
            <p className="text-[11px] font-semibold text-[#7A1C1C]/70 mb-1">Komposisi</p>
            <p className="text-sm leading-relaxed text-[#581414]/85">
              {item.ingredients.join(', ')}
            </p>
          </div>
        </div>

        {/* Bottom Action Row: Exact IDR Price + Optional Note Trigger + Add/Stepper */}
        <div className="pt-4 border-t border-[#581414]/10 flex items-center justify-between gap-3">
          <div className="flex flex-col">
            <span className="text-sm font-bold text-[#581414] tabular-nums">
              {formatIDR(item.price)}
            </span>
            {!isSoldOut && storeOpen && (
              <button
                type="button"
                onClick={() => onInspect(item)}
                className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#7A1C1C]/75 hover:text-[#7A1C1C] transition-colors text-left"
              >
                <SlidersHorizontal className="w-3 h-3" />
                <span>Tambah catatan dapur</span>
              </button>
            )}
          </div>

          {isSoldOut ? (
            <button
              type="button"
              disabled
              className="px-4 py-2 rounded-lg bg-[#581414]/10 text-[#581414]/50 text-xs font-bold cursor-not-allowed whitespace-nowrap shrink-0"
            >
              Habis
            </button>
          ) : qtyInCart > 0 ? (
            <div className="flex flex-col items-end gap-1 shrink-0">
              <div className="inline-flex items-center gap-1 rounded-lg border border-[#7A1C1C]/25 bg-[#FAF6F0] p-0.5">
                <button
                  type="button"
                  onClick={() => onUpdateQty(item.id, -1)}
                  className="w-9 h-9 rounded-md flex items-center justify-center text-[#7A1C1C] hover:bg-[#7A1C1C]/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C1C]"
                  aria-label={`Kurangi jumlah ${item.name}`}
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center text-sm font-extrabold text-[#581414] tabular-nums">
                  {qtyInCart}
                </span>
                <button
                  type="button"
                  disabled={isAddDisabled}
                  onClick={() => onUpdateQty(item.id, 1)}
                  className="w-9 h-9 rounded-md flex items-center justify-center bg-[#7A1C1C] text-[#FFFFFF] hover:bg-[#581414] disabled:bg-[#581414]/25 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C1C]"
                  aria-label={`Tambah jumlah ${item.name}`}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              {reachedStockLimit && (
                <span className="text-[10px] font-semibold text-[#92400E]">
                  Maksimal sesuai stok ({item.stock})
                </span>
              )}
            </div>
          ) : (
            <button
              type="button"
              disabled={isAddDisabled}
              onClick={() => onAdd(item)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#7A1C1C] hover:bg-[#581414] disabled:bg-[#581414]/25 disabled:cursor-not-allowed text-[#FFFFFF] text-xs font-bold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#7A1C1C]"
            >
              <Plus className="w-4 h-4 text-[#F4B41A]" />
              <span>{storeOpen ? 'Tambah' : 'Toko Tutup'}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export function MenuCardSkeleton() {
  return (
    <div
      className="bg-[#FFFFFF] rounded-xl border border-[#581414]/10 overflow-hidden"
      aria-hidden="true"
    >
      <div className="h-1 w-full bg-[#581414]/15" />
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#581414]/8">
          <div className="h-3.5 w-24 rounded bg-[#F3ECE1]" />
          <div className="h-5 w-24 rounded bg-[#F3ECE1]" />
        </div>
        <div className="flex items-baseline justify-between gap-4 pt-1">
          <div className="h-6 w-44 rounded bg-[#F3ECE1]" />
          <div className="h-6 w-12 rounded bg-[#F3ECE1]" />
        </div>
        <div className="space-y-2">
          <div className="h-3.5 w-full rounded bg-[#FAF6F0]" />
          <div className="h-3.5 w-4/5 rounded bg-[#FAF6F0]" />
        </div>
        <div className="pt-4 border-t border-[#581414]/8 flex items-center justify-between">
          <div className="h-5 w-24 rounded bg-[#F3ECE1]" />
          <div className="h-9 w-24 rounded-lg bg-[#F3ECE1]" />
        </div>
      </div>
    </div>
  );
}
