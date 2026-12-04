import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MapPin,
  MessageCircle,
  Navigation,
  X,
} from 'lucide-react';
import type { OrderRecord } from '../types';
import { WA_DISPLAY_NUMBER, formatIDR } from '../data/menu';

interface ReceiptModalProps {
  order: OrderRecord | null;
  onClose: () => void;
}

export function ReceiptModal({ order, onClose }: ReceiptModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
    if (!order) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [order, onClose]);

  if (!order) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(order.waText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#581414]/65 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FFFFFF] rounded-2xl border border-[#581414]/15 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-1.5 w-full bg-gradient-to-r from-[#7A1C1C] via-[#D49A2A] to-[#7A1C1C]" />

        <div className="px-6 py-4 border-b border-[#581414]/12 flex items-center justify-between gap-3 bg-[#FAF6F0]">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-[#166534] shrink-0" />
            <div>
              <h2
                id="receipt-modal-title"
                className="font-display text-lg font-bold text-[#581414] leading-tight"
              >
                Struk Pesanan Siap Dikirim
              </h2>
              <p className="text-xs font-mono font-bold text-[#7A1C1C]">
                {order.queueNo} · {order.createdAt}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#581414]/60 hover:text-[#7A1C1C] hover:bg-[#FFFFFF] transition-colors"
            aria-label="Tutup struk"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {/* Customer Details */}
          <div className="rounded-xl bg-[#FAF6F0] border border-[#581414]/12 p-3.5 text-xs space-y-1.5">
            <div className="flex justify-between gap-2">
              <span className="text-[#581414]/65">Pemesan</span>
              <span className="font-bold text-[#581414] text-right">
                {order.customerName} ({order.customerPhone})
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#581414]/65">Metode</span>
              <span className="font-bold text-[#7A1C1C] text-right">
                {order.method === 'pickup'
                  ? 'Ambil Sendiri (Pick Up)'
                  : `Self-Delivery (${order.distanceKm.toFixed(1)} km)`}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#581414]/65">Waktu</span>
              <span className="font-semibold text-[#581414] text-right">{order.timeSlot}</span>
            </div>
            {order.method === 'delivery' && (
              <div className="pt-1.5 border-t border-[#581414]/10">
                <p className="text-[#581414]/65">Alamat Pengantaran:</p>
                <p className="font-semibold text-[#581414] mt-0.5">{order.address}</p>
                {order.addressDetail && (
                  <p className="text-[11px] text-[#7A1C1C] font-semibold mt-0.5">
                    Detail / Patokan: {order.addressDetail}
                  </p>
                )}
                {(order.routeLink || order.mapsLink) && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {order.routeLink && (
                      <a
                        href={order.routeLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#FFFFFF] border border-[#581414]/20 text-[11px] font-bold text-[#7A1C1C] hover:bg-[#581414] hover:text-[#FFFFFF] transition-colors"
                      >
                        <Navigation className="w-3 h-3" />
                        <span>Rute Google Maps Kurir</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {order.mapsLink && (
                      <a
                        href={order.mapsLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#FFFFFF] border border-[#581414]/20 text-[11px] font-bold text-[#581414] hover:bg-[#F3ECE1] transition-colors"
                      >
                        <MapPin className="w-3 h-3 text-[#7A1C1C]" />
                        <span>Lihat Titik</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Items */}
          <div className="space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-wide text-[#581414]">
              Rincian Burger
            </p>
            <div className="divide-y divide-[#581414]/10 border border-[#581414]/12 rounded-xl px-3.5">
              {order.items.map((item, idx) => (
                <div key={`${item.menuId}-${idx}`} className="py-2.5 flex justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-[#581414]">
                      {item.qty}x {item.name}
                    </p>
                    {item.note && (
                      <p className="text-[11px] text-[#7A1C1C] italic mt-0.5">
                        Catatan: {item.note}
                      </p>
                    )}
                  </div>
                  <span className="font-bold text-[#581414] tabular-nums shrink-0">
                    {formatIDR(item.price * item.qty)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Totals */}
          <div className="rounded-xl bg-[#FAF6F0] border border-[#D49A2A]/40 p-3.5 text-xs space-y-1">
            <div className="flex justify-between text-[#581414]/75">
              <span>Subtotal</span>
              <span className="font-semibold tabular-nums">{formatIDR(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#581414]/75">
              <span>
                {order.method === 'pickup'
                  ? 'Ongkir (Pick Up)'
                  : `Ongkir Argo (${order.distanceKm.toFixed(1)} km)`}
              </span>
              <span className="font-semibold tabular-nums text-[#7A1C1C]">
                {order.shippingFee === 0 ? 'GRATIS (Rp 0)' : formatIDR(order.shippingFee)}
              </span>
            </div>
            <div className="pt-2 border-t border-[#581414]/12 flex items-baseline justify-between">
              <span className="text-sm font-extrabold text-[#581414]">Total Pembayaran</span>
              <span className="text-lg font-black text-[#D49A2A] tabular-nums">
                {formatIDR(order.total)}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-2.5 pt-1">
            <a
              href={order.waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-[#FFFFFF] text-sm font-extrabold flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Kirim ke WhatsApp ({WA_DISPLAY_NUMBER})</span>
            </a>

            <button
              type="button"
              onClick={() => void handleCopy()}
              className="w-full py-2.5 px-4 rounded-xl bg-[#FAF6F0] hover:bg-[#F3ECE1] border border-[#581414]/20 text-[#581414] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#166534]" />
                  <span>Format Pesanan Disalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Teks Format Order</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
