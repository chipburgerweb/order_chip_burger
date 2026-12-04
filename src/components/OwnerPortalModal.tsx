import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Check,
  Edit3,
  ExternalLink,
  KeyRound,
  LogOut,
  MapPin,
  Minus,
  Navigation,
  Package,
  Plus,
  RotateCcw,
  Save,
  Settings,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type {
  DeliveryConfig,
  DeliveryZone,
  MenuItem,
  OrderRecord,
  OrderStatus,
  StoreSettings,
} from '../types';
import { formatIDR, formatShortPrice, safePositiveInt } from '../data/menu';
import { calculateArgoFare } from '../utils/delivery';
import { ChipBurgerLogo } from './ChipBurgerLogo';

interface OwnerPortalModalProps {
  mode?: 'page' | 'modal';
  open: boolean;
  adminUnlocked: boolean;
  menu: MenuItem[];
  orders: OrderRecord[];
  storeSettings: StoreSettings;
  deliveryConfig: DeliveryConfig;
  onLogin: (password: string) => Promise<{ ok: boolean; error?: string }>;
  onLogout: () => void;
  onClose: () => void;
  onSaveMenu: (nextMenu: MenuItem[]) => Promise<void>;
  onSaveStoreSettings: (next: StoreSettings) => Promise<void>;
  onSaveDeliveryConfig: (next: DeliveryConfig) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onResetDefaults: () => Promise<void>;
}

type AdminTab = 'menu' | 'delivery' | 'orders';

interface MenuDraft {
  id: string;
  name: string;
  price: string;
  ingredientsText: string;
  stock: string;
  isBestSeller: boolean;
}

export function OwnerPortalModal({
  mode = 'page',
  open,
  adminUnlocked,
  menu,
  orders,
  storeSettings,
  deliveryConfig,
  onLogin,
  onLogout,
  onClose,
  onSaveMenu,
  onSaveStoreSettings,
  onSaveDeliveryConfig,
  onUpdateOrderStatus,
  onResetDefaults,
}: OwnerPortalModalProps) {
  const [tab, setTab] = useState<AdminTab>('menu');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [saveToast, setSaveToast] = useState<string | null>(null);

  // Menu CRUD state
  const [editingItem, setEditingItem] = useState<MenuDraft | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newMenuDraft, setNewMenuDraft] = useState<MenuDraft>({
    id: '',
    name: '',
    price: '35000',
    ingredientsText: 'Bun, Beef Patty, Chipsaus, Lettuce, Cheese Slice',
    stock: '20',
    isBestSeller: false,
  });
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Delivery, Zones & Store settings draft
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(storeSettings);
  const [deliveryDraft, setDeliveryDraft] = useState<DeliveryConfig>(deliveryConfig);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setSettingsDraft(storeSettings);
  }, [storeSettings]);

  useEffect(() => {
    setDeliveryDraft(deliveryConfig);
  }, [deliveryConfig]);

  useEffect(() => {
    if (!open || mode !== 'modal') return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, mode, onClose]);

  if (!open) return null;

  const notifySaved = (message: string) => {
    setSaveToast(message);
    window.setTimeout(() => setSaveToast(null), 2600);
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setLoggingIn(true);
    const res = await onLogin(password.trim());
    setLoggingIn(false);
    if (res.ok) {
      setPassword('');
    } else {
      setAuthError(res.error || 'Password admin salah.');
    }
  };

  const handleQuickStockDelta = async (itemId: string, delta: number) => {
    const next = menu.map((m) =>
      m.id === itemId ? { ...m, stock: Math.max(0, m.stock + delta) } : m,
    );
    await onSaveMenu(next);
    notifySaved('Stok diperbarui & langsung sinkron ke halaman pelanggan.');
  };

  const handleDirectStockInput = async (itemId: string, value: string) => {
    const parsed = safePositiveInt(value, 0);
    const next = menu.map((m) => (m.id === itemId ? { ...m, stock: parsed } : m));
    await onSaveMenu(next);
  };

  const handleToggleAvailable = async (item: MenuItem) => {
    const nextStock = item.stock > 0 ? 0 : 20;
    const next = menu.map((m) => (m.id === item.id ? { ...m, stock: nextStock } : m));
    await onSaveMenu(next);
    notifySaved(
      nextStock === 0
        ? `${item.name} ditandai Habis / Sold Out.`
        : `${item.name} kembali Tersedia (stok 20).`,
    );
  };

  const startEditItem = (item: MenuItem) => {
    setEditingItem({
      id: item.id,
      name: item.name,
      price: String(item.price),
      ingredientsText: item.ingredients.join(', '),
      stock: String(item.stock),
      isBestSeller: item.isBestSeller,
    });
    setShowAddForm(false);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    const cleanName = editingItem.name.trim().toUpperCase();
    const cleanPrice = safePositiveInt(editingItem.price, 0);
    const cleanStock = safePositiveInt(editingItem.stock, 0);
    const cleanIngredients = editingItem.ingredientsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (!cleanName || cleanPrice <= 0 || cleanIngredients.length === 0) return;

    const next = menu.map((m) =>
      m.id === editingItem.id
        ? {
            ...m,
            name: cleanName,
            price: cleanPrice,
            ingredients: cleanIngredients,
            stock: cleanStock,
            isBestSeller: editingItem.isBestSeller,
          }
        : m,
    );
    await onSaveMenu(next);
    setEditingItem(null);
    notifySaved(`Menu ${cleanName} berhasil disimpan.`);
  };

  const handleAddNewMenu = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = newMenuDraft.name.trim().toUpperCase();
    const cleanPrice = safePositiveInt(newMenuDraft.price, 0);
    const cleanStock = safePositiveInt(newMenuDraft.stock, 20);
    const cleanIngredients = newMenuDraft.ingredientsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (!cleanName || cleanPrice <= 0 || cleanIngredients.length === 0) return;

    const slug = `${cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${Date.now().toString(36).slice(-3)}`;

    const newItem: MenuItem = {
      id: slug,
      code: String(menu.length + 1).padStart(2, '0'),
      name: cleanName,
      price: cleanPrice,
      ingredients: cleanIngredients,
      tags: newMenuDraft.isBestSeller ? ['bestseller'] : [],
      isBestSeller: newMenuDraft.isBestSeller,
      stock: cleanStock,
    };

    await onSaveMenu([...menu, newItem]);
    setShowAddForm(false);
    setNewMenuDraft({
      id: '',
      name: '',
      price: '35000',
      ingredientsText: 'Bun, Beef Patty, Chipsaus, Lettuce, Cheese Slice',
      stock: '20',
      isBestSeller: false,
    });
    notifySaved(`Menu baru ${cleanName} ditambahkan.`);
  };

  const handleDeleteMenu = async (id: string) => {
    if (menu.length <= 1) return;
    const next = menu.filter((m) => m.id !== id);
    await onSaveMenu(next);
    setDeleteConfirmId(null);
    notifySaved('Menu dihapus & daftar pelanggan disinkronkan.');
  };

  const updateZoneDraft = (zoneId: string, patch: Partial<DeliveryZone>) => {
    setDeliveryDraft((prev) => ({
      ...prev,
      zones: prev.zones.map((z) => (z.id === zoneId ? { ...z, ...patch } : z)),
    }));
  };

  const handleSaveDeliveryAndStore = async (e: FormEvent) => {
    e.preventDefault();
    await onSaveDeliveryConfig(deliveryDraft);
    await onSaveStoreSettings(settingsDraft);
    notifySaved('Koordinat dapur, tarif argo, zona kecamatan, & status toko tersimpan.');
  };

  const handleResetAll = async () => {
    await onResetDefaults();
    setConfirmReset(false);
    notifySaved('Seluruh menu, tarif argo, & zona Banda Aceh dikembalikan ke setelan resmi.');
  };

  const sampleArgo1Km = calculateArgoFare(1.5, deliveryDraft);
  const sampleArgo4Km = calculateArgoFare(4.2, deliveryDraft);
  const sampleArgo7Km = calculateArgoFare(7.0, deliveryDraft);

  const loginCard = (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#FFFFFF] rounded-2xl border border-[#581414]/15 shadow-xl overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#7A1C1C] via-[#D49A2A] to-[#7A1C1C]" />
        <div className="p-7 text-center">
          <div className="flex justify-center mb-4">
            <ChipBurgerLogo size="admin" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#581414]">
            Portal Admin Chip Burger
          </h1>
          <p className="text-xs text-[#581414]/70 mt-1">
            Kelola stok menu real-time, harga, koordinat dapur, tarif argo, dan 4 zona Banda Aceh.
          </p>

          <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4 text-left">
            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-bold text-[#581414] mb-1.5"
              >
                Password Admin
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#7A1C1C]/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password portal..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#581414]/20 text-sm font-semibold text-[#581414] focus:outline-none focus:border-[#7A1C1C]"
                />
              </div>
            </div>

            {authError && (
              <p className="text-xs font-semibold text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3 rounded-xl bg-[#7A1C1C] hover:bg-[#581414] disabled:opacity-60 text-[#FFFFFF] text-sm font-extrabold transition-colors"
            >
              {loggingIn ? 'Memverifikasi...' : 'Masuk Portal Admin'}
            </button>
          </form>

          <button
            type="button"
            onClick={onClose}
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#7A1C1C] hover:text-[#581414] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Halaman Pemesanan</span>
          </button>
        </div>
      </div>
    </div>
  );

  if (!adminUnlocked) {
    if (mode === 'page') return loginCard;
    return (
      <div
        className="fixed inset-0 z-50 bg-[#581414]/65 backdrop-blur-[2px] overflow-y-auto"
        role="dialog"
        aria-modal="true"
      >
        {loginCard}
      </div>
    );
  }

  const dashboardBody = (
    <div className="min-h-screen bg-[#FAF6F0] text-[#581414] flex flex-col">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 bg-[#FFFFFF]/95 backdrop-blur border-b border-[#581414]/15">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FAF6F0] hover:bg-[#F3ECE1] border border-[#581414]/15 text-xs font-bold text-[#581414] transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#7A1C1C]" />
              <span className="hidden sm:inline">Kembali ke Menu</span>
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg font-bold text-[#581414] truncate">
                Portal Admin Chip Burger
              </h1>
              <p className="text-[11px] text-[#581414]/65 hidden sm:block">
                Perubahan menu, stok, tarif argo, &amp; zona langsung sinkron ke halaman pelanggan
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#7A1C1C]/25 text-xs font-bold text-[#7A1C1C] hover:bg-[#7A1C1C] hover:text-[#FFFFFF] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
            {mode === 'modal' && (
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#581414]/65 hover:bg-[#FAF6F0]"
                aria-label="Tutup portal"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {saveToast && (
          <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] px-4 py-3 text-xs font-bold text-[#166534] flex items-center gap-2 shadow-xs">
            <Check className="w-4 h-4 shrink-0" />
            <span>{saveToast}</span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[#581414]/15 pb-3">
          <button
            type="button"
            onClick={() => setTab('menu')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition-colors ${
              tab === 'menu'
                ? 'bg-[#7A1C1C] text-[#FFFFFF]'
                : 'bg-[#FFFFFF] border border-[#581414]/15 text-[#581414] hover:bg-[#F3ECE1]'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Menu &amp; Stok ({menu.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('delivery')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition-colors ${
              tab === 'delivery'
                ? 'bg-[#7A1C1C] text-[#FFFFFF]'
                : 'bg-[#FFFFFF] border border-[#581414]/15 text-[#581414] hover:bg-[#F3ECE1]'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>Dapur, Argo &amp; Zona Ongkir</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition-colors ${
              tab === 'orders'
                ? 'bg-[#7A1C1C] text-[#FFFFFF]'
                : 'bg-[#FFFFFF] border border-[#581414]/15 text-[#581414] hover:bg-[#F3ECE1]'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Antrean Pesanan ({orders.length})</span>
          </button>
        </div>

        {/* TAB 1: MENU & STOCK CRUD */}
        {tab === 'menu' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-[#581414]">
                  Kelola Daftar Menu &amp; Stok Harian
                </h2>
                <p className="text-xs text-[#581414]/70">
                  Stok bernilai 0 otomatis mengubah kartu pelanggan menjadi &ldquo;Habis / Sold
                  Out&rdquo;.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAddForm((prev) => !prev);
                  setEditingItem(null);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#7A1C1C] hover:bg-[#581414] text-[#FFFFFF] text-xs font-extrabold transition-colors"
              >
                <Plus className="w-4 h-4 text-[#F4B41A]" />
                <span>{showAddForm ? 'Tutup Form' : 'Tambah Menu Baru'}</span>
              </button>
            </div>

            {showAddForm && (
              <form
                onSubmit={handleAddNewMenu}
                className="bg-[#FFFFFF] rounded-2xl border-2 border-[#D49A2A] p-5 space-y-4"
              >
                <h3 className="text-sm font-extrabold text-[#581414]">Tambah Menu Baru</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#581414] mb-1">
                      Nama Menu *
                    </label>
                    <input
                      type="text"
                      required
                      value={newMenuDraft.name}
                      onChange={(e) =>
                        setNewMenuDraft({ ...newMenuDraft, name: e.target.value })
                      }
                      placeholder="Contoh: TRIPLE BEEF BURGER"
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#581414]/20 text-xs font-semibold text-[#581414]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#581414] mb-1">
                      Harga (Rp) *
                    </label>
                    <input
                      type="number"
                      min={1000}
                      step={500}
                      required
                      value={newMenuDraft.price}
                      onChange={(e) =>
                        setNewMenuDraft({ ...newMenuDraft, price: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#581414]/20 text-xs font-bold text-[#581414] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#581414] mb-1">
                      Stok Awal *
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={newMenuDraft.stock}
                      onChange={(e) =>
                        setNewMenuDraft({ ...newMenuDraft, stock: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#581414]/20 text-xs font-bold text-[#581414] tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#581414] mb-1">
                    Komposisi (pisahkan dengan koma) *
                  </label>
                  <input
                    type="text"
                    required
                    value={newMenuDraft.ingredientsText}
                    onChange={(e) =>
                      setNewMenuDraft({
                        ...newMenuDraft,
                        ingredientsText: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#581414]/20 text-xs font-medium text-[#581414]"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#581414] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newMenuDraft.isBestSeller}
                      onChange={(e) =>
                        setNewMenuDraft({
                          ...newMenuDraft,
                          isBestSeller: e.target.checked,
                        })
                      }
                      className="rounded border-[#581414]/30 accent-[#7A1C1C]"
                    />
                    <span>Tandai sebagai Best Seller</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="px-3.5 py-2 rounded-lg border border-[#581414]/20 text-xs font-bold text-[#581414]"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#7A1C1C] hover:bg-[#581414] text-[#FFFFFF] text-xs font-bold"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Simpan Menu</span>
                    </button>
                  </div>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {menu.map((item) => {
                const isEditing = editingItem?.id === item.id;

                if (isEditing && editingItem) {
                  return (
                    <form
                      key={item.id}
                      onSubmit={handleSaveEdit}
                      className="bg-[#FFFFFF] rounded-2xl border-2 border-[#7A1C1C] p-5 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#7A1C1C]">
                          Edit Menu {item.code}
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingItem(null)}
                          className="text-xs font-bold text-[#581414]/65"
                        >
                          Batal
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-[#581414] mb-1">
                            Nama Menu
                          </label>
                          <input
                            type="text"
                            required
                            value={editingItem.name}
                            onChange={(e) =>
                              setEditingItem({ ...editingItem, name: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#581414]/20 text-xs font-bold text-[#581414]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-[#581414] mb-1">
                            Harga (Rp)
                          </label>
                          <input
                            type="number"
                            min={1000}
                            step={500}
                            required
                            value={editingItem.price}
                            onChange={(e) =>
                              setEditingItem({ ...editingItem, price: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#581414]/20 text-xs font-bold text-[#581414] tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-[#581414] mb-1">
                            Stok
                          </label>
                          <input
                            type="number"
                            min={0}
                            required
                            value={editingItem.stock}
                            onChange={(e) =>
                              setEditingItem({ ...editingItem, stock: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#581414]/20 text-xs font-bold text-[#581414] tabular-nums"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#581414] mb-1">
                          Komposisi (pisahkan dengan koma)
                        </label>
                        <input
                          type="text"
                          required
                          value={editingItem.ingredientsText}
                          onChange={(e) =>
                            setEditingItem({
                              ...editingItem,
                              ingredientsText: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#581414]/20 text-xs font-medium text-[#581414]"
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#581414] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editingItem.isBestSeller}
                            onChange={(e) =>
                              setEditingItem({
                                ...editingItem,
                                isBestSeller: e.target.checked,
                              })
                            }
                            className="accent-[#7A1C1C]"
                          />
                          <span>Best Seller</span>
                        </label>
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#7A1C1C] hover:bg-[#581414] text-[#FFFFFF] text-xs font-bold"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Simpan Perubahan</span>
                        </button>
                      </div>
                    </form>
                  );
                }

                return (
                  <div
                    key={item.id}
                    className="bg-[#FFFFFF] rounded-xl border border-[#581414]/12 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#D49A2A]">
                          {item.code}
                        </span>
                        <h3 className="text-sm font-extrabold uppercase text-[#581414]">
                          {item.name}
                        </h3>
                        <span className="text-sm font-black text-[#D49A2A] tabular-nums">
                          {formatShortPrice(item.price)} ({formatIDR(item.price)})
                        </span>
                        {item.isBestSeller && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#FAF6F0] border border-[#D49A2A]/40 text-[#7A1C1C]">
                            Best Seller
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#581414]/70 mt-1">
                        {item.ingredients.join(', ')}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <div className="inline-flex items-center rounded-lg border border-[#581414]/20 bg-[#FAF6F0] p-0.5">
                        <button
                          type="button"
                          onClick={() => void handleQuickStockDelta(item.id, -1)}
                          className="w-8 h-8 rounded flex items-center justify-center text-[#7A1C1C] hover:bg-[#7A1C1C]/10"
                          aria-label={`Kurangi stok ${item.name}`}
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="number"
                          min={0}
                          max={999}
                          value={item.stock}
                          onChange={(e) =>
                            void handleDirectStockInput(item.id, e.target.value)
                          }
                          aria-label={`Stok ${item.name}`}
                          className="w-12 text-center bg-transparent text-xs font-extrabold text-[#581414] tabular-nums focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => void handleQuickStockDelta(item.id, 1)}
                          className="w-8 h-8 rounded flex items-center justify-center bg-[#7A1C1C] text-[#FFFFFF] hover:bg-[#581414]"
                          aria-label={`Tambah stok ${item.name}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleToggleAvailable(item)}
                        className={`px-3 py-2 rounded-lg text-[11px] font-extrabold border transition-colors ${
                          item.stock > 0
                            ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534] hover:bg-[#FEF2F2] hover:border-[#FECACA] hover:text-[#991B1B]'
                            : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B] hover:bg-[#F0FDF4] hover:border-[#BBF7D0] hover:text-[#166534]'
                        }`}
                      >
                        {item.stock > 0 ? 'Tersedia' : 'Habis'}
                      </button>

                      <button
                        type="button"
                        onClick={() => startEditItem(item)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#FAF6F0] hover:bg-[#F3ECE1] border border-[#581414]/15 text-xs font-bold text-[#581414]"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-[#7A1C1C]" />
                        <span>Edit</span>
                      </button>

                      {deleteConfirmId === item.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleDeleteMenu(item.id)}
                            className="px-2.5 py-2 rounded-lg bg-[#991B1B] text-[#FFFFFF] text-[11px] font-bold"
                          >
                            Hapus?
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(null)}
                            className="px-2 py-2 rounded-lg border border-[#581414]/20 text-[11px] font-bold text-[#581414]"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={menu.length <= 1}
                          onClick={() => setDeleteConfirmId(item.id)}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#581414]/50 hover:text-[#991B1B] hover:bg-[#FEF2F2] disabled:opacity-30 transition-colors"
                          aria-label={`Hapus ${item.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 2: ORIGIN STORE, ARGO TARIFF & 4 BANDA ACEH ZONES */}
        {tab === 'delivery' && (
          <form onSubmit={handleSaveDeliveryAndStore} className="space-y-5 max-w-4xl">
            {/* Origin Coordinates & Argo Tariff */}
            <div className="bg-[#FFFFFF] rounded-2xl border border-[#581414]/15 p-5 space-y-4">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#7A1C1C]" />
                <h2 className="text-sm font-extrabold text-[#581414]">
                  Koordinat Dapur (Jaya Baru) &amp; Tarif Argo Peta/GPS (Haversine × 1.3)
                </h2>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#581414] mb-1">
                  Nama Titik Dapur
                </label>
                <input
                  type="text"
                  required
                  value={deliveryDraft.originName}
                  onChange={(e) =>
                    setDeliveryDraft({ ...deliveryDraft, originName: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#581414]/20 text-xs font-semibold text-[#581414]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#581414] mb-1">
                    Origin Latitude (Default: 5.5396)
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    value={deliveryDraft.originLat}
                    onChange={(e) =>
                      setDeliveryDraft({
                        ...deliveryDraft,
                        originLat: Number(e.target.value) || 5.5396,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#581414]/20 text-xs font-mono font-bold text-[#581414]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#581414] mb-1">
                    Origin Longitude (Default: 95.3015)
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    value={deliveryDraft.originLng}
                    onChange={(e) =>
                      setDeliveryDraft({
                        ...deliveryDraft,
                        originLng: Number(e.target.value) || 95.3015,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#581414]/20 text-xs font-mono font-bold text-[#581414]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#581414]/10">
                <div>
                  <label className="block text-[11px] font-bold text-[#581414] mb-1">
                    Tarif Dasar Argo (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    required
                    value={deliveryDraft.baseFare}
                    onChange={(e) =>
                      setDeliveryDraft({
                        ...deliveryDraft,
                        baseFare: safePositiveInt(e.target.value, 5000),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#581414]/20 text-xs font-bold text-[#581414] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#581414] mb-1">
                    Jarak Minimum Dasar (km)
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    max={20}
                    step={0.5}
                    required
                    value={deliveryDraft.baseDistanceKm}
                    onChange={(e) =>
                      setDeliveryDraft({
                        ...deliveryDraft,
                        baseDistanceKm: Math.max(0.5, Number(e.target.value) || 2),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#581414]/20 text-xs font-bold text-[#581414] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#581414] mb-1">
                    Tarif Tambahan per km (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    required
                    value={deliveryDraft.perKmRate}
                    onChange={(e) =>
                      setDeliveryDraft({
                        ...deliveryDraft,
                        perKmRate: safePositiveInt(e.target.value, 2500),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#581414]/20 text-xs font-bold text-[#581414] tabular-nums"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-[#FAF6F0] border border-[#D49A2A]/40 p-3.5 text-xs">
                <p className="font-extrabold text-[#581414] mb-1.5">
                  Simulasi Otomatis Argo Peta/GPS:
                </p>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-[#FFFFFF] border border-[#581414]/10 p-2">
                    <span className="block text-[10px] text-[#581414]/65">1.5 km</span>
                    <span className="font-black text-[#D49A2A] tabular-nums">
                      {formatIDR(sampleArgo1Km)}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#FFFFFF] border border-[#581414]/10 p-2">
                    <span className="block text-[10px] text-[#581414]/65">4.2 km</span>
                    <span className="font-black text-[#D49A2A] tabular-nums">
                      {formatIDR(sampleArgo4Km)}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#FFFFFF] border border-[#581414]/10 p-2">
                    <span className="block text-[10px] text-[#581414]/65">7.0 km</span>
                    <span className="font-black text-[#D49A2A] tabular-nums">
                      {formatIDR(sampleArgo7Km)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Editable 4 Banda Aceh Delivery Zones */}
            <div className="bg-[#FFFFFF] rounded-2xl border border-[#581414]/15 p-5 space-y-4">
              <div>
                <h2 className="text-sm font-extrabold text-[#581414]">
                  Pengaturan Tarif &amp; Minimal Order Zona Kecamatan Banda Aceh
                </h2>
                <p className="text-xs text-[#581414]/65 mt-0.5">
                  Ubah ongkir flat zona maupun syarat minimal order (isi 0 jika tanpa syarat
                  minimal order atau gratis ongkir).
                </p>
              </div>

              <div className="space-y-3">
                {deliveryDraft.zones.map((zone) => (
                  <div
                    key={zone.id}
                    className="rounded-xl bg-[#FAF6F0] border border-[#581414]/12 p-3.5 space-y-2.5"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-[#581414] mb-1">
                          Nama Zona
                        </label>
                        <input
                          type="text"
                          required
                          value={zone.label}
                          onChange={(e) =>
                            updateZoneDraft(zone.id, { label: e.target.value })
                          }
                          className="w-full px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#581414]/20 text-xs font-bold text-[#581414]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#581414] mb-1">
                          Cakupan Area / Kecamatan
                        </label>
                        <input
                          type="text"
                          required
                          value={zone.areas}
                          onChange={(e) =>
                            updateZoneDraft(zone.id, { areas: e.target.value })
                          }
                          className="w-full px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#581414]/20 text-xs font-medium text-[#581414]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-[#581414] mb-1">
                          Ongkir Zona (Rp) — 0 = Gratis
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={500}
                          required
                          value={zone.fee}
                          onChange={(e) =>
                            updateZoneDraft(zone.id, {
                              fee: safePositiveInt(e.target.value, 0),
                            })
                          }
                          className="w-full px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#581414]/20 text-xs font-bold text-[#581414] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#581414] mb-1">
                          Minimal Order (Rp) — 0 = Tanpa Minimal
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={5000}
                          required
                          value={zone.minOrder}
                          onChange={(e) =>
                            updateZoneDraft(zone.id, {
                              minOrder: safePositiveInt(e.target.value, 0),
                            })
                          }
                          className="w-full px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#581414]/20 text-xs font-bold text-[#581414] tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Store Status & Banner */}
            <div className="bg-[#FFFFFF] rounded-2xl border border-[#581414]/15 p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-extrabold text-[#581414]">
                    Status Operasional Toko
                  </h2>
                  <p className="text-xs text-[#581414]/65">
                    Jika ditutup, tombol tambah pesanan pada laman pelanggan akan dinonaktifkan.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSettingsDraft({ ...settingsDraft, isOpen: !settingsDraft.isOpen })
                  }
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold border transition-colors ${
                    settingsDraft.isOpen
                      ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                      : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                  }`}
                >
                  {settingsDraft.isOpen ? 'Status: BUKA' : 'Status: TUTUP'}
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#581414] mb-1">
                  Pengumuman Jam Operasional
                </label>
                <input
                  type="text"
                  value={settingsDraft.openNotice}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, openNotice: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#581414]/20 text-xs font-medium text-[#581414]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#7A1C1C] hover:bg-[#581414] text-[#FFFFFF] text-xs font-extrabold transition-colors"
              >
                <Save className="w-4 h-4 text-[#F4B41A]" />
                <span>Simpan Konfigurasi Dapur, Argo &amp; Zona</span>
              </button>

              {confirmReset ? (
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-[#991B1B]">
                    Reset semua menu, argo &amp; zona?
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleResetAll()}
                    className="px-3 py-1.5 rounded-lg bg-[#991B1B] text-[#FFFFFF] font-bold"
                  >
                    Ya, Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-1.5 rounded-lg border border-[#581414]/20 font-bold text-[#581414]"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#581414]/20 text-xs font-bold text-[#581414]/80 hover:bg-[#FFFFFF]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset ke Default Resmi</span>
                </button>
              )}
            </div>
          </form>
        )}

        {/* TAB 3: ORDERS QUEUE */}
        {tab === 'orders' && (
          <section className="space-y-3">
            {orders.length === 0 ? (
              <div className="bg-[#FFFFFF] rounded-2xl border border-[#581414]/12 p-10 text-center">
                <ShoppingBag className="w-8 h-8 text-[#D49A2A] mx-auto mb-2" />
                <p className="text-sm font-bold text-[#581414]">Belum ada pesanan masuk</p>
                <p className="text-xs text-[#581414]/65 mt-1">
                  Pesanan yang dibuat pelanggan akan tampil otomatis di sini beserta tautan
                  rute kurir Google Maps gratis.
                </p>
              </div>
            ) : (
              orders.map((order) => (
                <div
                  key={order.id}
                  className="bg-[#FFFFFF] rounded-2xl border border-[#581414]/12 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono font-extrabold text-[#7A1C1C]">
                          {order.queueNo}
                        </span>
                        <span className="text-[#581414]/50">·</span>
                        <span className="font-bold text-[#581414]">
                          {order.customerName} ({order.customerPhone})
                        </span>
                      </div>
                      <p className="text-[11px] text-[#581414]/65 mt-0.5">
                        {order.createdAt} ·{' '}
                        {order.method === 'pickup'
                          ? 'Pick Up'
                          : order.pricingMode === 'zone_flat'
                            ? order.zoneLabel
                            : `Argo Peta/GPS (${order.distanceKm.toFixed(1)} km)`}
                      </p>
                    </div>
                    <span className="text-base font-black text-[#D49A2A] tabular-nums">
                      {formatIDR(order.total)}
                    </span>
                  </div>

                  <p className="text-xs font-semibold text-[#581414]">
                    {order.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}
                  </p>

                  {order.method === 'delivery' && order.address && (
                    <div className="text-xs text-[#581414]/80 flex flex-wrap items-center justify-between gap-2 bg-[#FAF6F0] rounded-lg px-3 py-2">
                      <span>{order.address}</span>
                      {order.routeLink && (
                        <a
                          href={order.routeLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-[#7A1C1C] hover:underline shrink-0"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          <span>Buka Rute Google Maps</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {(['Menunggu', 'Diproses', 'Selesai'] as OrderStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => void onUpdateOrderStatus(order.id, st)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                          order.status === st
                            ? 'bg-[#7A1C1C] border-[#7A1C1C] text-[#FFFFFF]'
                            : 'bg-[#FAF6F0] border-[#581414]/15 text-[#581414] hover:bg-[#F3ECE1]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </section>
        )}
      </main>
    </div>
  );

  if (mode === 'page') return dashboardBody;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#581414]/65 backdrop-blur-[2px] overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      {dashboardBody}
    </div>
  );
}
