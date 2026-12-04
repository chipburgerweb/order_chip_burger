import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import type {
  CartItem,
  CustomerCheckoutForm,
  DeliveryConfig,
  MenuItem,
} from '../types';
import {
  TIME_SLOTS,
  calculateOrderTotals,
  formatIDR,
  safePositiveInt,
} from '../data/menu';
import { DeliveryMapPicker } from './DeliveryMapPicker';

interface CartDrawerProps {
  open: boolean;
  cart: CartItem[];
  menu: MenuItem[];
  storeOpen: boolean;
  deliveryConfig: DeliveryConfig;
  form: CustomerCheckoutForm;
  onChangeForm: (next: CustomerCheckoutForm) => void;
  onClose: () => void;
  onUpdateQty: (menuId: string, note: string | undefined, delta: number) => void;
  onRemoveItem: (menuId: string, note: string | undefined) => void;
  onClearCart: () => void;
  onCheckout: () => { ok: boolean; error?: string };
}

function validatePhone(phone: string): boolean {
  const digits = phone.replace(/[^\d]/g, '');
  return digits.length >= 9 && digits.length <= 15;
}

export function CartDrawer({
  open,
  cart,
  menu,
  storeOpen,
  deliveryConfig,
  form,
  onChangeForm,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onCheckout,
}: CartDrawerProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!open) {
      setFormError(null);
      setConfirmClear(false);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const { itemCount, subtotal, shippingFee, minOrder, total, shippingLabel } =
    calculateOrderTotals(cart, form.deliveryMethod, form.location, deliveryConfig);

  const unmetMinOrder =
    form.deliveryMethod === 'delivery' && minOrder > 0 && subtotal < minOrder;

  // Stock verification map before checkout
  const menuById: Record<string, MenuItem> = {};
  for (const item of menu) {
    menuById[item.id] = item;
  }

  const cartQtyByMenuId: Record<string, number> = {};
  for (const c of cart) {
    cartQtyByMenuId[c.menuId] = (cartQtyByMenuId[c.menuId] ?? 0) + safePositiveInt(c.qty, 0);
  }

  const stockIssues: string[] = [];
  for (const [menuId, qty] of Object.entries(cartQtyByMenuId)) {
    const ref = menuById[menuId];
    if (!ref || ref.stock <= 0) {
      stockIssues.push(`${ref?.name ?? 'Menu'} sedang habis (Sold Out).`);
    } else if (qty > ref.stock) {
      stockIssues.push(`${ref.name} melebihi sisa stok (${ref.stock} porsi).`);
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!storeOpen) {
      setFormError('Maaf, dapur Chip Burger sedang tutup sementara.');
      return;
    }
    if (cart.length === 0) {
      setFormError('Keranjang masih kosong. Pilih burger terlebih dahulu.');
      return;
    }
    if (stockIssues.length > 0) {
      setFormError(stockIssues[0]);
      return;
    }
    if (unmetMinOrder) {
      setFormError(
        `Minimal order untuk zona terpilih adalah ${formatIDR(minOrder)}. Tambahkan pesanan ${formatIDR(minOrder - subtotal)} lagi atau pilih mode Argo Pin Peta/GPS.`,
      );
      return;
    }
    if (form.name.trim().length < 2) {
      setFormError('Masukkan Nama Pemesan minimal 2 karakter.');
      return;
    }
    if (!validatePhone(form.phone)) {
      setFormError('Masukkan Nomor WhatsApp aktif yang valid (contoh: 0822xxxxxxxx).');
      return;
    }
    if (form.deliveryMethod === 'delivery' && form.location.address.trim().length < 6) {
      setFormError(
        'Masukkan alamat lengkap pengantaran (nama jalan, nomor rumah, atau patokan) atau tekan tombol GPS.',
      );
      return;
    }

    const result = onCheckout();
    if (!result.ok && result.error) {
      setFormError(result.error);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#581414]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#FFFFFF] h-full flex flex-col shadow-2xl border-l border-[#581414]/15"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#581414]/12 flex items-center justify-between gap-3 bg-[#FAF6F0]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#7A1C1C] text-[#F4B41A] flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="cart-drawer-title"
                className="font-display text-lg font-bold text-[#581414] leading-tight"
              >
                Keranjang &amp; Checkout
              </h2>
              <p className="text-[11px] text-[#581414]/70 tabular-nums">
                {itemCount} porsi dipilih · Peta &amp; Zona Banda Aceh
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#581414]/65 hover:text-[#7A1C1C] hover:bg-[#FFFFFF] transition-colors shrink-0"
            aria-label="Tutup keranjang"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {cart.length === 0 ? (
            <div className="py-16 text-center">
              <ShoppingBag className="w-10 h-10 text-[#D49A2A] mx-auto mb-3" />
              <p className="text-sm font-bold text-[#581414]">Keranjang Anda masih kosong</p>
              <p className="text-xs text-[#581414]/70 mt-1 max-w-xs mx-auto">
                Tambahkan burger favorit dari daftar menu untuk menghitung ongkir dan
                mengirim pesanan ke WhatsApp Chip Burger.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 px-4 py-2 rounded-lg bg-[#7A1C1C] hover:bg-[#581414] text-[#FFFFFF] text-xs font-bold transition-colors"
              >
                Lihat Daftar Menu
              </button>
            </div>
          ) : (
            <>
              {/* Cart Items List */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-extrabold uppercase tracking-wide text-[#581414]">
                    Item Pesanan
                  </span>
                  {confirmClear ? (
                    <div className="flex items-center gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => {
                          onClearCart();
                          setConfirmClear(false);
                        }}
                        className="font-bold text-[#991B1B] underline"
                      >
                        Ya, Kosongkan
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClear(false)}
                        className="font-semibold text-[#581414]/70"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClear(true)}
                      className="text-[11px] font-semibold text-[#7A1C1C]/75 hover:text-[#7A1C1C] transition-colors"
                    >
                      Kosongkan keranjang
                    </button>
                  )}
                </div>

                <div className="divide-y divide-[#581414]/10 border border-[#581414]/12 rounded-xl px-3.5 bg-[#FFFFFF]">
                  {cart.map((item) => {
                    const ref = menuById[item.menuId];
                    const stockLeft = ref?.stock ?? 0;
                    const totalQtyThisMenu = cartQtyByMenuId[item.menuId] ?? item.qty;
                    const atLimit = totalQtyThisMenu >= stockLeft;
                    const lineTotal = safePositiveInt(item.qty, 0) * safePositiveInt(item.price, 0);

                    return (
                      <div
                        key={`${item.menuId}-${item.note ?? ''}`}
                        className="py-3 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold uppercase text-[#581414] leading-snug">
                            {item.name}
                          </p>
                          <p className="text-xs font-bold text-[#D49A2A] mt-0.5 tabular-nums">
                            {formatIDR(lineTotal)}
                            <span className="text-[11px] font-medium text-[#581414]/55 ml-1.5">
                              ({formatIDR(item.price)} / pcs)
                            </span>
                          </p>
                          {item.note && (
                            <p className="text-[11px] text-[#7A1C1C] italic mt-0.5 break-words">
                              Catatan: {item.note}
                            </p>
                          )}
                          {stockLeft <= 0 && (
                            <p className="text-[11px] font-bold text-[#991B1B] mt-0.5">
                              Stok habis — silakan hapus item ini.
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <div className="inline-flex items-center rounded-lg border border-[#581414]/15 bg-[#FAF6F0] p-0.5">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.menuId, item.note, -1)}
                              className="w-7 h-7 rounded flex items-center justify-center text-[#7A1C1C] hover:bg-[#7A1C1C]/10 transition-colors"
                              aria-label={`Kurangi ${item.name}`}
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-7 text-center text-xs font-extrabold text-[#581414] tabular-nums">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              disabled={atLimit}
                              onClick={() => onUpdateQty(item.menuId, item.note, 1)}
                              className="w-7 h-7 rounded flex items-center justify-center bg-[#7A1C1C] text-[#FFFFFF] hover:bg-[#581414] disabled:bg-[#581414]/25 disabled:cursor-not-allowed transition-colors"
                              aria-label={`Tambah ${item.name}`}
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.menuId, item.note)}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-[#581414]/50 hover:text-[#991B1B] hover:bg-[#FEF2F2] transition-colors"
                            aria-label={`Hapus ${item.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {stockIssues.length > 0 && (
                <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 flex items-start gap-2 text-xs text-[#991B1B]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Periksa sisa stok sebelum checkout:</p>
                    <ul className="list-disc pl-4 mt-1 space-y-0.5">
                      {stockIssues.map((issue) => (
                        <li key={issue}>{issue}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* Checkout Form */}
              <form id="chipburger-checkout-form" onSubmit={handleSubmit} className="space-y-4">
                <p className="text-xs font-extrabold uppercase tracking-wide text-[#581414]">
                  Data Pemesan &amp; Pengiriman
                </p>

                {/* Delivery Method Toggle */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeForm({ ...form, deliveryMethod: 'delivery' })
                    }
                    className={`p-3 rounded-xl border text-left transition-all ${
                      form.deliveryMethod === 'delivery'
                        ? 'border-[#7A1C1C] bg-[#7A1C1C]/5 shadow-xs'
                        : 'border-[#581414]/15 bg-[#FFFFFF] hover:border-[#581414]/35'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-extrabold text-[#581414]">
                      <Truck className="w-4 h-4 text-[#7A1C1C]" />
                      <span>Self-Delivery</span>
                    </div>
                    <p className="text-[11px] text-[#581414]/65 mt-1">
                      Argo Peta/GPS atau Zona
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onChangeForm({ ...form, deliveryMethod: 'pickup' })
                    }
                    className={`p-3 rounded-xl border text-left transition-all ${
                      form.deliveryMethod === 'pickup'
                        ? 'border-[#7A1C1C] bg-[#7A1C1C]/5 shadow-xs'
                        : 'border-[#581414]/15 bg-[#FFFFFF] hover:border-[#581414]/35'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-extrabold text-[#581414]">
                      <Store className="w-4 h-4 text-[#7A1C1C]" />
                      <span>Ambil Sendiri</span>
                    </div>
                    <p className="text-[11px] text-[#166534] font-semibold mt-1">
                      Pick Up · Ongkir Rp 0
                    </p>
                  </button>
                </div>

                {/* Name & WhatsApp */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="checkout-name"
                      className="block text-[11px] font-bold text-[#581414] mb-1"
                    >
                      Nama Pemesan *
                    </label>
                    <input
                      id="checkout-name"
                      type="text"
                      required
                      maxLength={80}
                      value={form.name}
                      onChange={(e) => onChangeForm({ ...form, name: e.target.value })}
                      placeholder="Nama lengkap Anda"
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#581414]/20 text-xs font-medium text-[#581414] placeholder:text-[#581414]/40 focus:outline-none focus:border-[#7A1C1C]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="checkout-phone"
                      className="block text-[11px] font-bold text-[#581414] mb-1"
                    >
                      Nomor WhatsApp *
                    </label>
                    <input
                      id="checkout-phone"
                      type="tel"
                      required
                      maxLength={20}
                      value={form.phone}
                      onChange={(e) => onChangeForm({ ...form, phone: e.target.value })}
                      placeholder="0822-xxxx-xxxx"
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#581414]/20 text-xs font-medium text-[#581414] placeholder:text-[#581414]/40 focus:outline-none focus:border-[#7A1C1C]"
                    />
                  </div>
                </div>

                {/* Free Leaflet + OpenStreetMap + 4 Banda Aceh Zones Picker */}
                {form.deliveryMethod === 'delivery' && (
                  <DeliveryMapPicker
                    deliveryConfig={deliveryConfig}
                    location={form.location}
                    subtotal={subtotal}
                    onChangeLocation={(nextLoc) =>
                      onChangeForm({ ...form, location: nextLoc })
                    }
                  />
                )}

                {/* Time Slot */}
                <div>
                  <label
                    htmlFor="checkout-timeslot"
                    className="block text-[11px] font-bold text-[#581414] mb-1"
                  >
                    Jadwal Pengantaran / Pengambilan
                  </label>
                  <select
                    id="checkout-timeslot"
                    value={form.timeSlot}
                    onChange={(e) =>
                      onChangeForm({ ...form, timeSlot: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#581414]/20 text-xs font-medium text-[#581414] focus:outline-none focus:border-[#7A1C1C]"
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>

                {/* General Order Notes */}
                <div>
                  <label
                    htmlFor="checkout-notes"
                    className="block text-[11px] font-bold text-[#581414] mb-1"
                  >
                    Catatan Tambahan (Opsional)
                  </label>
                  <input
                    id="checkout-notes"
                    type="text"
                    maxLength={180}
                    value={form.notes}
                    onChange={(e) => onChangeForm({ ...form, notes: e.target.value })}
                    placeholder="Misal: minta saus ekstra / telepon saat sudah depan pagar"
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#581414]/20 text-xs font-medium text-[#581414] placeholder:text-[#581414]/40 focus:outline-none focus:border-[#7A1C1C]"
                  />
                </div>

                {formError && (
                  <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3 py-2.5 text-xs font-semibold text-[#991B1B] flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}
              </form>
            </>
          )}
        </div>

        {/* Sticky Checkout Footer */}
        {cart.length > 0 && (
          <div className="px-5 py-4 border-t border-[#581414]/15 bg-[#FAF6F0] space-y-3">
            <div className="space-y-1 text-xs">
              <div className="flex items-center justify-between text-[#581414]/75">
                <span>Subtotal ({itemCount} porsi)</span>
                <span className="font-semibold tabular-nums">{formatIDR(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[#581414]/75">
                <span className="truncate">{shippingLabel}</span>
                <span className="font-semibold tabular-nums text-[#7A1C1C] shrink-0">
                  {shippingFee === 0 ? 'GRATIS (Rp 0)' : formatIDR(shippingFee)}
                </span>
              </div>
              <div className="pt-2 border-t border-[#581414]/12 flex items-baseline justify-between">
                <span className="text-sm font-extrabold text-[#581414]">
                  Total Pembayaran
                </span>
                <span className="text-lg font-black text-[#D49A2A] tabular-nums">
                  {formatIDR(total)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              form="chipburger-checkout-form"
              disabled={!storeOpen || stockIssues.length > 0 || unmetMinOrder}
              className="w-full py-3 px-4 rounded-xl bg-[#7A1C1C] hover:bg-[#581414] disabled:bg-[#581414]/30 disabled:cursor-not-allowed text-[#FFFFFF] text-sm font-extrabold flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              <MessageCircle className="w-4 h-4 text-[#F4B41A]" />
              <span>
                {unmetMinOrder
                  ? `Minimal Order ${formatIDR(minOrder)}`
                  : 'Buat Struk & Pesan via WhatsApp'}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
