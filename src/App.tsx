import { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  Instagram,
  Lock,
  MapPin,
  MessageCircle,
  RefreshCw,
  Search,
  ShoppingBag,
  Sparkles,
  Truck,
} from 'lucide-react';
import type { MenuCategoryFilter, MenuItem, OrderRecord } from './types';
import {
  INSTAGRAM_HANDLE,
  INSTAGRAM_URL,
  WA_DISPLAY_NUMBER,
  WA_TARGET_NUMBER,
  calculateOrderTotals,
  formatIDR,
  safePositiveInt,
} from './data/menu';
import { useStore } from './context/StoreContext';
import { ChipBurgerLogo } from './components/ChipBurgerLogo';
import { MenuCard, MenuCardSkeleton } from './components/MenuCard';
import { ItemDetailModal } from './components/ItemDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { ReceiptModal } from './components/ReceiptModal';
import { OrderHistoryModal } from './components/OrderHistoryModal';
import { OwnerPortalModal } from './components/OwnerPortalModal';

const CATEGORY_OPTIONS: Array<{ id: MenuCategoryFilter; label: string }> = [
  { id: 'all', label: 'Semua Menu' },
  { id: 'bestseller', label: 'Best Seller' },
  { id: 'double-cheese', label: 'Double Cheese' },
  { id: 'no-salad', label: 'Tanpa Sayur' },
];

function isAdminPath(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.pathname.replace(/\/+$/, '') === '/admin';
}

export default function App() {
  const {
    menu,
    storeSettings,
    deliveryConfig,
    cart,
    orders,
    checkoutForm,
    syncState,
    adminUnlocked,
    setCheckoutForm,
    refreshStore,
    addToCart,
    updateCardCartQty,
    updateDrawerCartQty,
    removeCartItem,
    clearCart,
    reorderFromHistory,
    submitCheckoutOrder,
    loginAdmin,
    logoutAdmin,
    saveMenuList,
    saveStoreSettings,
    saveDeliveryConfig,
    resetAllDefaults,
    updateOrderStatus,
  } = useStore();

  // Route state supporting /admin cleanly via History API without page reload loops
  const [adminViewOpen, setAdminViewOpen] = useState<boolean>(() => isAdminPath());
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<MenuCategoryFilter>('all');

  const [inspectItem, setInspectItem] = useState<MenuItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<OrderRecord | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  useEffect(() => {
    const handlePopState = () => {
      setAdminViewOpen(isAdminPath());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const openAdminRoute = () => {
    if (!isAdminPath()) {
      window.history.pushState({ admin: true }, '', '/admin');
    }
    setAdminViewOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeAdminRoute = () => {
    if (isAdminPath()) {
      window.history.pushState({ admin: false }, '', '/');
    }
    setAdminViewOpen(false);
  };

  const cartQtyMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of cart) {
      map[item.menuId] = (map[item.menuId] ?? 0) + safePositiveInt(item.qty, 0);
    }
    return map;
  }, [cart]);

  const cartSummary = useMemo(
    () =>
      calculateOrderTotals(
        cart,
        checkoutForm.deliveryMethod,
        checkoutForm.location,
        deliveryConfig,
      ),
    [cart, checkoutForm.deliveryMethod, checkoutForm.location, deliveryConfig],
  );

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menu.filter((item) => {
      const matchCat =
        activeCategory === 'all'
          ? true
          : activeCategory === 'bestseller'
            ? item.isBestSeller
            : item.tags.includes(activeCategory);

      if (!matchCat) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.ingredients.some((ing) => ing.toLowerCase().includes(q))
      );
    });
  }, [menu, searchQuery, activeCategory]);

  const handleCheckout = () => {
    const res = submitCheckoutOrder();
    if (res.ok && res.order) {
      setCartOpen(false);
      setActiveReceipt(res.order);
      return { ok: true };
    }
    return { ok: false, error: res.error };
  };

  const handleReorder = (order: OrderRecord) => {
    const ok = reorderFromHistory(order);
    if (ok) {
      setCartOpen(true);
    }
  };

  // Dedicated /admin page view
  if (adminViewOpen) {
    return (
      <OwnerPortalModal
        mode="page"
        open={true}
        adminUnlocked={adminUnlocked}
        menu={menu}
        orders={orders}
        storeSettings={storeSettings}
        deliveryConfig={deliveryConfig}
        onLogin={loginAdmin}
        onLogout={logoutAdmin}
        onClose={closeAdminRoute}
        onSaveMenu={saveMenuList}
        onSaveStoreSettings={saveStoreSettings}
        onSaveDeliveryConfig={saveDeliveryConfig}
        onUpdateOrderStatus={updateOrderStatus}
        onResetDefaults={resetAllDefaults}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#581414] flex flex-col">
      {/* Store Closed Banner */}
      {!storeSettings.isOpen && (
        <div className="bg-[#7A1C1C] text-[#FAF6F0] text-center px-4 py-2 text-xs font-semibold">
          Dapur Chip Burger sedang tutup sementara. Daftar menu tetap dapat dilihat, namun
          pemesanan dibuka kembali saat jam operasional.
        </div>
      )}

      {/* Header — 3-zone uncluttered navigation with full transparent SVG logo */}
      <header className="sticky top-0 z-40 bg-[#FAF6F0]/95 backdrop-blur border-b border-[#581414]/12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
          <a
            href="#beranda"
            className="flex items-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1C1C] rounded-lg"
            aria-label="Chip Burger — Beranda"
          >
            <ChipBurgerLogo size="nav" />
          </a>

          <nav
            aria-label="Navigasi Utama"
            className="hidden md:flex items-center gap-6 text-xs font-bold text-[#581414]"
          >
            <a
              href="#menu"
              className="hover:text-[#7A1C1C] transition-colors whitespace-nowrap"
            >
              Daftar Menu
            </a>
            <a
              href="#cara-pesan"
              className="hover:text-[#7A1C1C] transition-colors whitespace-nowrap"
            >
              Cara Pesan
            </a>
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="hover:text-[#7A1C1C] transition-colors whitespace-nowrap"
            >
              Riwayat ({orders.length})
            </button>
            <a
              href="#kontak"
              className="hover:text-[#7A1C1C] transition-colors whitespace-nowrap"
            >
              Kontak
            </a>
          </nav>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#7A1C1C] hover:bg-[#581414] text-[#FFFFFF] text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 shadow-xs"
          >
            <ShoppingBag className="w-4 h-4 text-[#F4B41A]" />
            <span>Pesanan</span>
            <span className="px-1.5 py-0.5 rounded-md bg-[#F4B41A] text-[#581414] text-[11px] font-black tabular-nums">
              {cartSummary.itemCount}
            </span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main id="beranda" className="flex-1 pb-28 sm:pb-16">
        {/* Typographic Menu Poster Hero (Zero Food Photos) */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-8">
          <div className="relative bg-[#FFFFFF] rounded-2xl border border-[#581414]/15 px-6 sm:px-10 py-8 sm:py-11 text-center shadow-[0_8px_32px_rgba(88,20,20,0.05)]">
            <span
              className="pointer-events-none absolute top-3.5 left-3.5 w-6 h-6 border-t-2 border-l-2 border-[#D49A2A]/70 rounded-tl-sm"
              aria-hidden="true"
            />
            <span
              className="pointer-events-none absolute top-3.5 right-3.5 w-6 h-6 border-t-2 border-r-2 border-[#D49A2A]/70 rounded-tr-sm"
              aria-hidden="true"
            />
            <span
              className="pointer-events-none absolute bottom-3.5 left-3.5 w-6 h-6 border-b-2 border-l-2 border-[#D49A2A]/70 rounded-bl-sm"
              aria-hidden="true"
            />
            <span
              className="pointer-events-none absolute bottom-3.5 right-3.5 w-6 h-6 border-b-2 border-r-2 border-[#D49A2A]/70 rounded-br-sm"
              aria-hidden="true"
            />

            <div className="flex justify-center mb-4">
              <ChipBurgerLogo size="hero" />
            </div>

            <div className="max-w-xl mx-auto border-y border-[#581414]/25 py-2.5 my-4">
              <p className="text-xs sm:text-sm font-extrabold tracking-[0.14em] text-[#7A1C1C]">
                ★ 100% ORIGINAL BEEF PATTY ★
              </p>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-black text-[#581414] tracking-tight leading-tight">
              Menu Resmi Chip Burger
            </h1>

            <p className="mt-3 text-sm text-[#581414]/75 max-w-xl mx-auto leading-relaxed">
              {storeSettings.openNotice}
            </p>

            {/* Quick Value Highlights */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold text-[#581414]/80">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#D49A2A]" />
                <span>{storeSettings.hoursLabel}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-[#D49A2A]" />
                <span>
                  Gratis Ongkir Zona Jaya Baru · Argo Peta/GPS mulai{' '}
                  {formatIDR(deliveryConfig.baseFare)}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#D49A2A]" />
                <span>Jaya Baru, Banda Aceh</span>
              </span>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <a
                href="#menu"
                className="px-6 py-3 rounded-xl bg-[#7A1C1C] hover:bg-[#581414] text-[#FFFFFF] text-xs sm:text-sm font-extrabold transition-colors shadow-xs"
              >
                Pilih Burger Sekarang
              </a>
              <button
                type="button"
                onClick={() => setHistoryOpen(true)}
                className="px-5 py-3 rounded-xl bg-[#FAF6F0] hover:bg-[#F3ECE1] border border-[#581414]/20 text-[#581414] text-xs sm:text-sm font-bold transition-colors"
              >
                Riwayat Pesanan ({orders.length})
              </button>
            </div>
          </div>
        </section>

        {/* Menu Section */}
        <section id="menu" className="max-w-5xl mx-auto px-4 sm:px-6 pt-2 pb-10 space-y-5">
          {/* Toolbar: Search, Filters & Stock Refresh */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {CATEGORY_OPTIONS.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                    activeCategory === cat.id
                      ? 'bg-[#7A1C1C] text-[#FFFFFF]'
                      : 'bg-[#FFFFFF] border border-[#581414]/15 text-[#581414] hover:border-[#7A1C1C]/40'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 md:w-60">
                <Search className="w-3.5 h-3.5 text-[#581414]/45 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari burger atau komposisi..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#581414]/15 text-xs font-medium text-[#581414] placeholder:text-[#581414]/40 focus:outline-none focus:border-[#7A1C1C]"
                />
              </div>

              <button
                type="button"
                onClick={() => void refreshStore()}
                disabled={syncState.loading}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FFFFFF] hover:bg-[#F3ECE1] border border-[#581414]/15 text-xs font-bold text-[#581414] shrink-0 disabled:opacity-60 transition-colors"
                title="Perbarui sisa stok menu"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-[#7A1C1C] ${syncState.loading ? 'animate-spin' : ''}`}
                />
                <span className="hidden sm:inline">Cek Stok</span>
              </button>
            </div>
          </div>

          {syncState.error && (
            <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-4 py-2.5 text-xs text-[#92400E] flex items-center justify-between gap-3">
              <span>{syncState.error}</span>
              <button
                type="button"
                onClick={() => void refreshStore()}
                className="font-bold underline shrink-0"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {/* Typographic Menu Grid (2 Columns on Desktop, 1 on Mobile) */}
          {syncState.loading && menu.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              {Array.from({ length: 6 }).map((_, idx) => (
                <MenuCardSkeleton key={idx} />
              ))}
            </div>
          ) : filteredMenu.length === 0 ? (
            <div className="bg-[#FFFFFF] rounded-2xl border border-[#581414]/12 p-10 text-center">
              <Sparkles className="w-7 h-7 text-[#D49A2A] mx-auto mb-2" />
              <p className="text-sm font-bold text-[#581414]">
                Menu tidak ditemukan untuk pencarian tersebut
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('all');
                }}
                className="mt-3 text-xs font-bold text-[#7A1C1C] underline"
              >
                Tampilkan semua menu
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              {filteredMenu.map((item) => (
                <MenuCard
                  key={item.id}
                  item={item}
                  qtyInCart={cartQtyMap[item.id] ?? 0}
                  storeOpen={storeSettings.isOpen}
                  onAdd={(m) => addToCart(m, 1)}
                  onUpdateQty={updateCardCartQty}
                  onInspect={setInspectItem}
                />
              ))}
            </div>
          )}
        </section>

        {/* Cara Pesan & Zona Ongkir */}
        <section id="cara-pesan" className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
          <div className="bg-[#FFFFFF] rounded-2xl border border-[#581414]/12 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#581414]/10">
              <h2 className="font-display text-2xl font-bold text-[#581414]">
                Cara Pemesanan &amp; Tarif Pengantaran
              </h2>
              <span className="text-xs font-semibold text-[#7A1C1C]">
                Self-Delivery Banda Aceh &amp; Pick Up
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="space-y-1.5">
                <span className="font-mono text-xs font-bold text-[#D49A2A]">01</span>
                <h3 className="text-sm font-extrabold text-[#581414]">
                  Pilih Burger &amp; Catatan Dapur
                </h3>
                <p className="text-xs leading-relaxed text-[#581414]/75">
                  Tekan Tambah pada burger pilihan Anda. Sisa stok terpantau real-time agar
                  pesanan selalu sesuai ketersediaan dapur.
                </p>
              </div>
              <div className="space-y-1.5">
                <span className="font-mono text-xs font-bold text-[#D49A2A]">02</span>
                <h3 className="text-sm font-extrabold text-[#581414]">
                  Geser Pin Peta / GPS atau Pilih Zona
                </h3>
                <p className="text-xs leading-relaxed text-[#581414]/75">
                  Gunakan peta interaktif OpenStreetMap &amp; tombol GPS untuk hitung argo
                  otomatis, atau pilih cepat 4 Zona Kecamatan Banda Aceh.
                </p>
              </div>
              <div className="space-y-1.5">
                <span className="font-mono text-xs font-bold text-[#D49A2A]">03</span>
                <h3 className="text-sm font-extrabold text-[#581414]">
                  Kirim Struk ke WhatsApp
                </h3>
                <p className="text-xs leading-relaxed text-[#581414]/75">
                  Struk lengkap berisi rincian menu, ongkir, dan tautan rute Google Maps kurir
                  otomatis siap dikirim ke {WA_DISPLAY_NUMBER}.
                </p>
              </div>
            </div>

            {/* Live Banda Aceh 4-Zone Summary Table */}
            <div className="pt-4 border-t border-[#581414]/10">
              <p className="text-xs font-extrabold uppercase tracking-wide text-[#7A1C1C] mb-3">
                Tarif Cepat Zona Kecamatan Banda Aceh
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {deliveryConfig.zones.map((zone) => (
                  <div
                    key={zone.id}
                    className="rounded-xl bg-[#FAF6F0] border border-[#581414]/10 px-3.5 py-2.5 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#581414]">{zone.label}</p>
                      <p className="text-[11px] text-[#581414]/70 mt-0.5 leading-snug">
                        {zone.areas}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="block text-xs font-black text-[#D49A2A] tabular-nums">
                        {zone.fee === 0 ? 'GRATIS' : formatIDR(zone.fee)}
                      </span>
                      {zone.minOrder > 0 && (
                        <span className="block text-[10px] font-semibold text-[#7A1C1C] tabular-nums">
                          Min. {formatIDR(zone.minOrder)}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer — Original Unaltered Logo + Contacts + Subtle Admin Lock Button */}
      <footer
        id="kontak"
        className="bg-[#581414] text-[#FAF6F0] border-t-4 border-[#D49A2A]"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 pb-28 sm:pb-10">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            <div className="space-y-3">
              <ChipBurgerLogo size="footer" onDarkSurface />
              <p className="text-xs text-[#FAF6F0]/80 max-w-sm leading-relaxed">
                ★ 100% Original Beef Patty ★ — Dapur Chip Burger, Jaya Baru, Banda Aceh.
                Dipanggang segar setiap pesanan masuk.
              </p>
            </div>

            <div className="space-y-2.5 text-xs">
              <p className="font-extrabold uppercase tracking-wider text-[#F4B41A]">
                Kontak Resmi Pemesanan
              </p>
              <a
                href={`https://wa.me/${WA_TARGET_NUMBER}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-[#FAF6F0] hover:text-[#F4B41A] transition-colors font-semibold"
              >
                <MessageCircle className="w-4 h-4 text-[#F4B41A]" />
                <span>WhatsApp: {WA_DISPLAY_NUMBER}</span>
              </a>
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-[#FAF6F0] hover:text-[#F4B41A] transition-colors font-semibold"
              >
                <Instagram className="w-4 h-4 text-[#F4B41A]" />
                <span>Instagram: {INSTAGRAM_HANDLE}</span>
              </a>
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-[#FAF6F0]/15 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#FAF6F0]/70">
            <span>© {new Date().getFullYear()} Chip Burger Banda Aceh. All rights reserved.</span>
            <button
              type="button"
              onClick={openAdminRoute}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#FAF6F0]/20 text-[#FAF6F0]/80 hover:text-[#F4B41A] hover:border-[#F4B41A]/50 transition-colors"
              aria-label="Buka Portal Admin"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile-Safe Floating Cart Summary Bar */}
      {cartSummary.itemCount > 0 && !cartOpen && (
        <div className="fixed bottom-4 left-4 right-4 z-40 max-w-xl mx-auto pointer-events-none">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="pointer-events-auto w-full rounded-2xl bg-[#7A1C1C] hover:bg-[#581414] text-[#FFFFFF] px-4 py-3.5 shadow-[0_12px_32px_rgba(88,20,20,0.35)] border border-[#D49A2A]/45 flex items-center justify-between gap-3 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-[#F4B41A] text-[#581414] font-black text-sm flex items-center justify-center shrink-0 tabular-nums">
                {cartSummary.itemCount}
              </span>
              <div className="text-left min-w-0">
                <p className="text-xs font-extrabold leading-tight truncate">
                  Lihat Keranjang &amp; Hitung Ongkir
                </p>
                <p className="text-[11px] text-[#FAF6F0]/80 truncate">
                  Subtotal {formatIDR(cartSummary.subtotal)}
                </p>
              </div>
            </div>
            <span className="text-xs font-extrabold text-[#F4B41A] shrink-0">
              Checkout →
            </span>
          </button>
        </div>
      )}

      {/* Modals & Drawers */}
      <ItemDetailModal
        item={inspectItem}
        currentQtyInCart={inspectItem ? (cartQtyMap[inspectItem.id] ?? 0) : 0}
        storeOpen={storeSettings.isOpen}
        onClose={() => setInspectItem(null)}
        onAddToCart={addToCart}
      />

      <CartDrawer
        open={cartOpen}
        cart={cart}
        menu={menu}
        storeOpen={storeSettings.isOpen}
        deliveryConfig={deliveryConfig}
        form={checkoutForm}
        onChangeForm={setCheckoutForm}
        onClose={() => setCartOpen(false)}
        onUpdateQty={updateDrawerCartQty}
        onRemoveItem={removeCartItem}
        onClearCart={clearCart}
        onCheckout={handleCheckout}
      />

      <ReceiptModal order={activeReceipt} onClose={() => setActiveReceipt(null)} />

      <OrderHistoryModal
        open={historyOpen}
        orders={orders}
        onClose={() => setHistoryOpen(false)}
        onViewReceipt={(order) => {
          setHistoryOpen(false);
          setActiveReceipt(order);
        }}
        onReorder={handleReorder}
      />
    </div>
  );
}
