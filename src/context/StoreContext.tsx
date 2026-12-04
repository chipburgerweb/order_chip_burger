import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  CartItem,
  CustomerCheckoutForm,
  DeliveryConfig,
  MenuItem,
  OrderRecord,
  OrderStatus,
  StockSyncState,
  StoreSettings,
  StoreSnapshot,
} from '../types';
import {
  DEFAULT_STORE_SETTINGS,
  INITIAL_MENU,
  TIME_SLOTS,
  buildWhatsAppReceipt,
  calculateOrderTotals,
  safePositiveInt,
} from '../data/menu';
import {
  DEFAULT_DELIVERY_CONFIG,
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsPointUrl,
  estimateRoadDistanceKm,
} from '../utils/delivery';
import {
  STORAGE_KEYS,
  readAdminSessionFlag,
  readAdminSessionToken,
  safeReadCart,
  safeReadCustomerForm,
  safeReadOrders,
  safeReadSnapshot,
  safeWriteLocalStorage,
  sanitizeDeliveryConfig,
  sanitizeMenuList,
  sanitizeStoreSettings,
  toSafePositiveInt,
  writeAdminSessionFlag,
  writeAdminSessionToken,
} from '../utils/storage';
import {
  authenticateAdmin,
  fetchAdminOrders,
  fetchCentralizedStore,
  pushOrderStatusToServer,
  pushOrderToServer,
  pushStoreSnapshot,
} from '../services/stockService';

const DEFAULT_SNAPSHOT: StoreSnapshot = {
  menu: INITIAL_MENU,
  storeSettings: DEFAULT_STORE_SETTINGS,
  deliveryConfig: DEFAULT_DELIVERY_CONFIG,
  updatedAt: 0,
};

const DEFAULT_CUSTOMER_FORM: CustomerCheckoutForm = {
  name: '',
  phone: '',
  deliveryMethod: 'delivery',
  timeSlot: TIME_SLOTS[0],
  notes: '',
  location: {
    address: '',
    addressDetail: '',
    destLat: DEFAULT_DELIVERY_CONFIG.originLat,
    destLng: DEFAULT_DELIVERY_CONFIG.originLng,
    distanceKm: 1.0,
    distanceSource: 'map_pin',
  },
};

const BROADCAST_CHANNEL_NAME = 'chipburger_store_sync_channel_v4';

interface StoreContextValue {
  menu: MenuItem[];
  storeSettings: StoreSettings;
  deliveryConfig: DeliveryConfig;
  cart: CartItem[];
  orders: OrderRecord[];
  checkoutForm: CustomerCheckoutForm;
  syncState: StockSyncState;
  adminUnlocked: boolean;
  setCheckoutForm: (next: CustomerCheckoutForm) => void;
  refreshStore: () => Promise<void>;
  addToCart: (item: MenuItem, qty?: number, note?: string) => void;
  updateCardCartQty: (menuId: string, delta: number) => void;
  updateDrawerCartQty: (menuId: string, note: string | undefined, delta: number) => void;
  removeCartItem: (menuId: string, note: string | undefined) => void;
  clearCart: () => void;
  reorderFromHistory: (order: OrderRecord) => boolean;
  submitCheckoutOrder: () => { ok: boolean; order?: OrderRecord; error?: string };
  loginAdmin: (password: string) => Promise<{ ok: boolean; error?: string }>;
  logoutAdmin: () => void;
  saveMenuList: (nextMenu: MenuItem[]) => Promise<void>;
  saveStoreSettings: (next: StoreSettings) => Promise<void>;
  saveDeliveryConfig: (next: DeliveryConfig) => Promise<void>;
  saveDeliveryAndStore: (
    nextDelivery: DeliveryConfig,
    nextSettings: StoreSettings,
  ) => Promise<void>;
  resetAllDefaults: () => Promise<void>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<StoreSnapshot>(() =>
    safeReadSnapshot(DEFAULT_SNAPSHOT),
  );
  // Always keep a ref to the latest snapshot so sequential saves never overwrite each other via stale closures
  const snapshotRef = useRef<StoreSnapshot>(snapshot);
  snapshotRef.current = snapshot;

  const [cart, setCart] = useState<CartItem[]>(() =>
    safeReadCart(safeReadSnapshot(DEFAULT_SNAPSHOT).menu),
  );
  const [orders, setOrders] = useState<OrderRecord[]>(() => safeReadOrders());
  const [checkoutForm, setCheckoutFormState] = useState<CustomerCheckoutForm>(() =>
    safeReadCustomerForm(DEFAULT_CUSTOMER_FORM),
  );
  const [syncState, setSyncState] = useState<StockSyncState>({
    loading: true,
    source: 'local',
    error: null,
    lastSyncedAt: null,
  });

  // Session persistence via sessionStorage (keeps both login flag & server token across refreshes)
  const [adminUnlocked, setAdminUnlocked] = useState<boolean>(() => readAdminSessionFlag());
  const [adminToken, setAdminToken] = useState<string | null>(() => readAdminSessionToken());
  const adminTokenRef = useRef<string | null>(adminToken);
  adminTokenRef.current = adminToken;

  const commitSnapshot = useCallback(
    async (
      updater: (prev: StoreSnapshot) => StoreSnapshot,
      pushRemote: boolean,
    ) => {
      const next = updater(snapshotRef.current);
      snapshotRef.current = next;
      setSnapshot(next);
      safeWriteLocalStorage(STORAGE_KEYS.snapshot, next);

      // Broadcast instant sync across open tabs
      if (typeof BroadcastChannel !== 'undefined') {
        try {
          const ch = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
          ch.postMessage({ type: 'snapshot_updated', snapshot: next });
          ch.close();
        } catch {
          // Ignore
        }
      }

      if (pushRemote) {
        await pushStoreSnapshot(next, adminTokenRef.current);
      }
    },
    [],
  );

  // Persist cart, orders, and checkout form safely
  useEffect(() => {
    safeWriteLocalStorage(STORAGE_KEYS.cart, cart);
  }, [cart]);

  useEffect(() => {
    safeWriteLocalStorage(STORAGE_KEYS.orders, orders);
  }, [orders]);

  useEffect(() => {
    safeWriteLocalStorage(STORAGE_KEYS.customer, checkoutForm);
  }, [checkoutForm]);

  // Listen to cross-tab localStorage `storage` events AND BroadcastChannel for real-time sync
  useEffect(() => {
    const handleStorageEvent = (event: StorageEvent) => {
      if (event.key === STORAGE_KEYS.snapshot && event.newValue) {
        try {
          const parsed = JSON.parse(event.newValue) as Record<string, unknown>;
          setSnapshot((prev) => {
            const next: StoreSnapshot = {
              menu: sanitizeMenuList(parsed.menu, prev.menu),
              storeSettings: sanitizeStoreSettings(parsed.storeSettings, prev.storeSettings),
              deliveryConfig: sanitizeDeliveryConfig(parsed.deliveryConfig, prev.deliveryConfig),
              updatedAt: toSafePositiveInt(parsed.updatedAt, Date.now()),
            };
            snapshotRef.current = next;
            return next;
          });
        } catch {
          // Ignore malformed event
        }
      } else if (event.key === STORAGE_KEYS.orders && event.newValue) {
        setOrders(safeReadOrders());
      }
    };

    window.addEventListener('storage', handleStorageEvent);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
        channel.onmessage = (msg: MessageEvent) => {
          const data = msg.data as { type?: string; snapshot?: StoreSnapshot } | undefined;
          if (data?.type === 'snapshot_updated' && data.snapshot) {
            snapshotRef.current = data.snapshot;
            setSnapshot(data.snapshot);
          }
        };
      } catch {
        channel = null;
      }
    }

    return () => {
      window.removeEventListener('storage', handleStorageEvent);
      if (channel) channel.close();
    };
  }, []);

  // Keep cart synced whenever admin edits item name/price or removes a menu item
  useEffect(() => {
    const menuLookup: Record<string, MenuItem> = {};
    for (const item of snapshot.menu) {
      menuLookup[item.id] = item;
    }

    setCart((prev) =>
      prev
        .map((c) => {
          const ref = menuLookup[c.menuId];
          if (!ref) return null;
          return { ...c, name: ref.name, price: ref.price };
        })
        .filter((c): c is CartItem => c !== null && c.qty > 0),
    );
  }, [snapshot.menu]);

  // Initial centralized store sync
  const refreshStore = useCallback(async () => {
    setSyncState((prev) => ({ ...prev, loading: true, error: null }));
    const current = safeReadSnapshot(DEFAULT_SNAPSHOT);
    const result = await fetchCentralizedStore(current);
    snapshotRef.current = result.snapshot;
    setSnapshot(result.snapshot);
    safeWriteLocalStorage(STORAGE_KEYS.snapshot, result.snapshot);
    setSyncState({
      loading: false,
      source: result.source,
      error: result.error,
      lastSyncedAt: result.syncedAt,
    });
  }, []);

  useEffect(() => {
    void refreshStore();
  }, [refreshStore]);

  // Sync server orders whenever admin is unlocked with a valid server token
  useEffect(() => {
    if (!adminUnlocked || !adminToken) return;
    let active = true;
    void fetchAdminOrders(adminToken).then((serverOrders) => {
      if (!active || !serverOrders) return;
      setOrders((localOrders) => {
        const mergedMap = new Map<string, OrderRecord>();
        for (const o of serverOrders) mergedMap.set(o.id, o);
        for (const o of localOrders) {
          if (!mergedMap.has(o.id)) mergedMap.set(o.id, o);
        }
        return Array.from(mergedMap.values()).slice(0, 200);
      });
    });
    return () => {
      active = false;
    };
  }, [adminUnlocked, adminToken]);

  // Recalculate customer delivery distance automatically if admin updates kitchen origin coordinates
  useEffect(() => {
    const { originLat, originLng } = snapshot.deliveryConfig;
    setCheckoutFormState((prev) => {
      if (prev.location.destLat === null || prev.location.destLng === null) return prev;
      const recalculated = estimateRoadDistanceKm(
        originLat,
        originLng,
        prev.location.destLat,
        prev.location.destLng,
      );
      if (recalculated === prev.location.distanceKm) return prev;
      return {
        ...prev,
        location: { ...prev.location, distanceKm: recalculated },
      };
    });
  }, [snapshot.deliveryConfig.originLat, snapshot.deliveryConfig.originLng]);

  // Cart mutations (strict stock enforcement, zero NaN, zero negatives)
  const addToCart = useCallback((item: MenuItem, requestedQty = 1, note = '') => {
    if (item.stock <= 0 || !snapshotRef.current.storeSettings.isOpen) return;
    const safeAdd = safePositiveInt(requestedQty, 1);
    if (safeAdd <= 0) return;

    const cleanNote = note.trim() || undefined;
    setCart((prev) => {
      const currentTotal = prev
        .filter((c) => c.menuId === item.id)
        .reduce((sum, c) => sum + safePositiveInt(c.qty, 0), 0);
      const remaining = Math.max(0, item.stock - currentTotal);
      const allowed = Math.min(safeAdd, remaining);
      if (allowed <= 0) return prev;

      const idx = prev.findIndex(
        (c) => c.menuId === item.id && (c.note ?? undefined) === cleanNote,
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          qty: safePositiveInt(next[idx].qty + allowed, next[idx].qty),
          price: item.price,
        };
        return next;
      }
      return [
        ...prev,
        {
          menuId: item.id,
          name: item.name,
          price: item.price,
          qty: allowed,
          note: cleanNote,
        },
      ];
    });
  }, []);

  const updateCardCartQty = useCallback((menuId: string, delta: number) => {
    const target = snapshotRef.current.menu.find((m) => m.id === menuId);
    if (!target) return;

    setCart((prev) => {
      if (delta > 0) {
        const currentTotal = prev
          .filter((c) => c.menuId === menuId)
          .reduce((sum, c) => sum + safePositiveInt(c.qty, 0), 0);
        if (currentTotal >= target.stock) return prev;
      }
      const plainIdx = prev.findIndex((c) => c.menuId === menuId && !c.note);
      const idx =
        plainIdx >= 0 ? plainIdx : prev.map((c) => c.menuId).lastIndexOf(menuId);
      if (idx < 0) return prev;

      const nextQty = safePositiveInt(prev[idx].qty + delta, 0);
      if (nextQty <= 0) {
        return prev.filter((_, i) => i !== idx);
      }
      const next = [...prev];
      next[idx] = { ...next[idx], qty: nextQty };
      return next;
    });
  }, []);

  const updateDrawerCartQty = useCallback(
    (menuId: string, note: string | undefined, delta: number) => {
      const target = snapshotRef.current.menu.find((m) => m.id === menuId);
      if (!target) return;

      setCart((prev) => {
        if (delta > 0) {
          const currentTotal = prev
            .filter((c) => c.menuId === menuId)
            .reduce((sum, c) => sum + safePositiveInt(c.qty, 0), 0);
          if (currentTotal >= target.stock) return prev;
        }
        return prev
          .map((item) => {
            if (item.menuId === menuId && (item.note ?? undefined) === note) {
              return { ...item, qty: safePositiveInt(item.qty + delta, 0) };
            }
            return item;
          })
          .filter((item) => item.qty > 0);
      });
    },
    [],
  );

  const removeCartItem = useCallback((menuId: string, note: string | undefined) => {
    setCart((prev) =>
      prev.filter(
        (item) => !(item.menuId === menuId && (item.note ?? undefined) === note),
      ),
    );
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const reorderFromHistory = useCallback((order: OrderRecord): boolean => {
    const restored: CartItem[] = [];
    for (const orderItem of order.items) {
      const ref = snapshotRef.current.menu.find((m) => m.id === orderItem.menuId);
      if (ref && ref.stock > 0) {
        const clamped = Math.min(safePositiveInt(orderItem.qty, 1), ref.stock);
        if (clamped > 0) {
          restored.push({
            menuId: ref.id,
            name: ref.name,
            price: ref.price,
            qty: clamped,
            note: orderItem.note,
          });
        }
      }
    }
    if (restored.length === 0) return false;
    setCart(restored);
    return true;
  }, []);

  const generateNextQueueNo = (): string => {
    const todayKey = new Date().toISOString().slice(0, 10);
    let nextSeq = 1;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.queueSeq);
      if (raw) {
        const parsed = JSON.parse(raw) as { date?: string; seq?: number };
        if (parsed.date === todayKey) {
          nextSeq = toSafePositiveInt(parsed.seq, 0) + 1;
        }
      }
    } catch {
      nextSeq = 1;
    }
    safeWriteLocalStorage(STORAGE_KEYS.queueSeq, { date: todayKey, seq: nextSeq });
    return `#CB-${String(nextSeq).padStart(3, '0')}`;
  };

  const submitCheckoutOrder = useCallback((): {
    ok: boolean;
    order?: OrderRecord;
    error?: string;
  } => {
    const currentSnap = snapshotRef.current;
    if (!currentSnap.storeSettings.isOpen) {
      return { ok: false, error: 'Toko sedang tutup sementara.' };
    }
    if (cart.length === 0) {
      return { ok: false, error: 'Keranjang pesanan masih kosong.' };
    }

    const requestedTotals: Record<string, number> = {};
    for (const item of cart) {
      requestedTotals[item.menuId] =
        (requestedTotals[item.menuId] ?? 0) + safePositiveInt(item.qty, 0);
    }

    for (const [menuId, totalQty] of Object.entries(requestedTotals)) {
      const stockItem = currentSnap.menu.find((m) => m.id === menuId);
      if (!stockItem || stockItem.stock <= 0) {
        return {
          ok: false,
          error: `${stockItem?.name ?? 'Menu'} sedang habis. Hapus item dari keranjang.`,
        };
      }
      if (totalQty > stockItem.stock) {
        return {
          ok: false,
          error: `Jumlah ${stockItem.name} (${totalQty} pcs) melebihi sisa stok (${stockItem.stock} pcs).`,
        };
      }
    }

    const { location, deliveryMethod } = checkoutForm;
    const { subtotal, shippingFee, total } = calculateOrderTotals(
      cart,
      deliveryMethod,
      location,
      currentSnap.deliveryConfig,
    );

    const navLat =
      location.destLat !== null ? location.destLat : currentSnap.deliveryConfig.originLat;
    const navLng =
      location.destLng !== null ? location.destLng : currentSnap.deliveryConfig.originLng;

    const mapsLink =
      deliveryMethod === 'delivery' ? buildGoogleMapsPointUrl(navLat, navLng) : null;
    const routeLink =
      deliveryMethod === 'delivery' ? buildGoogleMapsDirectionsUrl(navLat, navLng) : null;

    const distanceKm = deliveryMethod === 'delivery' ? Math.max(0.2, location.distanceKm) : 0;
    const queueNo = generateNextQueueNo();
    const orderItems = cart.map((i) => ({
      menuId: i.menuId,
      name: i.name,
      qty: safePositiveInt(i.qty, 1),
      price: safePositiveInt(i.price, 0),
      note: i.note,
    }));

    const { waText, waUrl } = buildWhatsAppReceipt({
      queueNo,
      customerName: checkoutForm.name.trim(),
      customerPhone: checkoutForm.phone.trim(),
      method: deliveryMethod,
      timeSlot: checkoutForm.timeSlot,
      address: location.address.trim(),
      addressDetail: location.addressDetail.trim(),
      distanceKm,
      mapsLink,
      routeLink,
      notes: checkoutForm.notes.trim(),
      items: orderItems,
      subtotal,
      shippingFee,
      total,
    });

    const newOrder: OrderRecord = {
      id: `${Date.now()}-${queueNo}`,
      queueNo,
      createdAt: new Date().toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      customerName: checkoutForm.name.trim(),
      customerPhone: checkoutForm.phone.trim(),
      method: deliveryMethod,
      timeSlot: checkoutForm.timeSlot,
      address: location.address.trim(),
      addressDetail: location.addressDetail.trim() || undefined,
      distanceKm,
      mapsLink,
      routeLink,
      notes: checkoutForm.notes.trim(),
      items: orderItems,
      subtotal,
      shippingFee,
      total,
      status: 'Menunggu',
      waText,
      waUrl,
    };

    void commitSnapshot(
      (prev) => ({
        ...prev,
        menu: prev.menu.map((item) => {
          const used = requestedTotals[item.id] ?? 0;
          return used > 0 ? { ...item, stock: Math.max(0, item.stock - used) } : item;
        }),
        updatedAt: Date.now(),
      }),
      false,
    );

    setOrders((prev) => [newOrder, ...prev]);
    setCart([]);
    void pushOrderToServer(newOrder);

    return { ok: true, order: newOrder };
  }, [cart, checkoutForm, commitSnapshot]);

  // Admin auth & CRUD mutations
  const loginAdmin = useCallback(async (password: string) => {
    const res = await authenticateAdmin(password);
    if (res.ok) {
      setAdminToken(res.token);
      adminTokenRef.current = res.token;
      writeAdminSessionToken(res.token);
      setAdminUnlocked(true);
      writeAdminSessionFlag(true);
      return { ok: true };
    }
    return { ok: false, error: res.error || 'Password admin tidak sesuai.' };
  }, []);

  const logoutAdmin = useCallback(() => {
    setAdminToken(null);
    adminTokenRef.current = null;
    writeAdminSessionToken(null);
    setAdminUnlocked(false);
    writeAdminSessionFlag(false);
  }, []);

  const saveMenuList = useCallback(
    async (nextMenu: MenuItem[]) => {
      const reindexed = nextMenu.map((item, idx) => ({
        ...item,
        code: String(idx + 1).padStart(2, '0'),
      }));
      await commitSnapshot(
        (prev) => ({ ...prev, menu: reindexed, updatedAt: Date.now() }),
        true,
      );
    },
    [commitSnapshot],
  );

  const saveStoreSettings = useCallback(
    async (next: StoreSettings) => {
      await commitSnapshot(
        (prev) => ({ ...prev, storeSettings: next, updatedAt: Date.now() }),
        true,
      );
    },
    [commitSnapshot],
  );

  const saveDeliveryConfig = useCallback(
    async (next: DeliveryConfig) => {
      await commitSnapshot(
        (prev) => ({ ...prev, deliveryConfig: next, updatedAt: Date.now() }),
        true,
      );
    },
    [commitSnapshot],
  );

  const saveDeliveryAndStore = useCallback(
    async (nextDelivery: DeliveryConfig, nextSettings: StoreSettings) => {
      await commitSnapshot(
        (prev) => ({
          ...prev,
          deliveryConfig: nextDelivery,
          storeSettings: nextSettings,
          updatedAt: Date.now(),
        }),
        true,
      );
    },
    [commitSnapshot],
  );

  const resetAllDefaults = useCallback(async () => {
    await commitSnapshot(
      () => ({
        menu: INITIAL_MENU,
        storeSettings: DEFAULT_STORE_SETTINGS,
        deliveryConfig: DEFAULT_DELIVERY_CONFIG,
        updatedAt: Date.now(),
      }),
      true,
    );
  }, [commitSnapshot]);

  const updateOrderStatus = useCallback(async (orderId: string, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((order) => (order.id === orderId ? { ...order, status } : order)),
    );
    await pushOrderStatusToServer(orderId, status, adminTokenRef.current);
  }, []);

  const value = useMemo<StoreContextValue>(
    () => ({
      menu: snapshot.menu,
      storeSettings: snapshot.storeSettings,
      deliveryConfig: snapshot.deliveryConfig,
      cart,
      orders,
      checkoutForm,
      syncState,
      adminUnlocked,
      setCheckoutForm: setCheckoutFormState,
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
      saveDeliveryAndStore,
      resetAllDefaults,
      updateOrderStatus,
    }),
    [
      snapshot,
      cart,
      orders,
      checkoutForm,
      syncState,
      adminUnlocked,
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
      saveDeliveryAndStore,
      resetAllDefaults,
      updateOrderStatus,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
