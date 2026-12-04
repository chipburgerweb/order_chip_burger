import { useEffect } from 'react';
import { Receipt, RotateCcw, X } from 'lucide-react';
import type { OrderRecord } from '../types';
import { formatIDR } from '../data/menu';

interface OrderHistoryModalProps {
  open: boolean;
  orders: OrderRecord[];
  onClose: () => void;
  onViewReceipt: (order: OrderRecord) => void;
  onReorder: (order: OrderRecord) => void;
}

export function OrderHistoryModal({
  open,
  orders,
  onClose,
  onViewReceipt,
  onReorder,
}: OrderHistoryModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#581414]/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-history-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#FFFFFF] rounded-2xl border border-[#581414]/15 shadow-2xl max-h-[85vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#581414]/12 flex items-center justify-between gap-4">
          <div>
            <h2
              id="order-history-title"
              className="font-display text-xl font-bold text-[#581414]"
            >
              Riwayat Pesanan Anda
            </h2>
            <p className="text-xs text-[#581414]/70 mt-0.5">
              Tersimpan aman di perangkat ini untuk buka ulang struk atau pesan ulang.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#581414]/60 hover:text-[#7A1C1C] hover:bg-[#FAF6F0] transition-colors shrink-0"
            aria-label="Tutup riwayat pesanan"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {orders.length === 0 ? (
            <div className="py-12 text-center">
              <Receipt className="w-8 h-8 text-[#D49A2A] mx-auto mb-2.5" />
              <p className="text-sm font-bold text-[#581414]">Belum ada riwayat pesanan</p>
              <p className="text-xs text-[#581414]/70 mt-1">
                Pesanan yang Anda kirim via WhatsApp akan tercatat otomatis beserta nomor
                antreannya.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#581414]/10">
              {orders.map((order) => (
                <div key={order.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-[#7A1C1C]">
                      <span className="font-mono font-bold text-[#581414]">
                        {order.queueNo}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold">{order.status}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {order.method === 'delivery' ? 'Self-Delivery' : 'Ambil Sendiri'}
                      </span>
                    </div>
                    <span className="font-sans text-base font-extrabold text-[#D49A2A] tabular-nums">
                      {formatIDR(order.total)}
                    </span>
                  </div>

                  <p className="text-xs text-[#581414]/65 mt-1">
                    {order.customerName} · {order.createdAt}
                  </p>

                  <p className="text-xs text-[#581414]/85 mt-2 font-medium">
                    {order.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onViewReceipt(order)}
                      className="px-3 py-1.5 rounded-lg bg-[#FAF6F0] hover:bg-[#F3ECE1] border border-[#581414]/20 text-xs font-bold text-[#581414] transition-colors"
                    >
                      Lihat Struk &amp; WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onReorder(order);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#7A1C1C] hover:bg-[#7A1C1C]/8 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Pesan Lagi</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
