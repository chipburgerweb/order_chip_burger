import type {
  CartItem,
  CustomerCheckoutForm,
  DeliveryConfig,
  DeliveryZone,
  MenuItem,
  OrderRecord,
  StoreSettings,
  StoreSnapshot,
} from '../types';
import { DEFAULT_DELIVERY_CONFIG, DEFAULT_DELIVERY_ZONES } from './delivery';

export const STORAGE_KEYS = {
  snapshot: 'chipburger_store_snapshot_v4',
  cart: 'chipburger_cart_v4',
  orders: 'chipburger_orders_v4',
  customer: 'chipburger_customer_v4',
  queueSeq: 'chipburger_queue_seq_v4',
  adminSession: 'chipburger_admin_session_v4',
} as const;

export function toSafePositiveInt(value: unknown, fallback = 0): number {
  const num = Number(value);
  if (!Number.isFinite(num) || Number.isNaN(num)) return fallback;
  return Math.max(0, Math.floor(num));
}

export function toSafePrice(value: unknown, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num) || Number.isNaN(num) || num <= 0) return fallback;
  return Math.round(num);
}

export function toSafeNumber(value: unknown, fallback: number, min: number, max: number): number {
  const num = Number(value);
  if (!Number.isFinite(num) || Number.isNaN(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function safeWriteLocalStorage(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Gracefully ignore private mode or storage quota errors
  }
}

export function sanitizeMenuList(rawList: unknown, fallback: MenuItem[]): MenuItem[] {
  if (!Array.isArray(rawList) || rawList.length === 0) return fallback;

  const cleaned: MenuItem[] = [];
  const seenIds = new Set<string>();

  for (const entry of rawList) {
    if (typeof entry !== 'object' || entry === null) continue;
    const rec = entry as Record<string, unknown>;
    const id = typeof rec.id === 'string' && rec.id.trim() ? rec.id.trim() : '';
    const name = typeof rec.name === 'string' && rec.name.trim() ? rec.name.trim().toUpperCase() : '';
    if (!id || !name || seenIds.has(id)) continue;
    seenIds.add(id);

    const ingredients = Array.isArray(rec.ingredients)
      ? rec.ingredients
          .filter((i): i is string => typeof i === 'string' && i.trim().length > 0)
          .map((i) => i.trim())
      : typeof rec.ingredients === 'string'
        ? rec.ingredients
            .split(',')
            .map((i) => i.trim())
            .filter(Boolean)
        : [];

    const tags = Array.isArray(rec.tags)
      ? rec.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
      : [];

    const code =
      typeof rec.code === 'string' && rec.code.trim()
        ? rec.code.trim()
        : String(cleaned.length + 1).padStart(2, '0');

    cleaned.push({
      id,
      code,
      name,
      price: toSafePrice(rec.price, 25000),
      ingredients: ingredients.length > 0 ? ingredients : ['Bun', 'Beef Patty', 'Chipsaus'],
      tags,
      isBestSeller: Boolean(rec.isBestSeller || tags.includes('bestseller')),
      stock: toSafePositiveInt(rec.stock, 0),
    });
  }

  return cleaned.length > 0 ? cleaned : fallback;
}

export function sanitizeDeliveryZones(
  rawZones: unknown,
  fallback: DeliveryZone[] = DEFAULT_DELIVERY_ZONES,
): DeliveryZone[] {
  if (!Array.isArray(rawZones) || rawZones.length === 0) return fallback;

  const cleaned: DeliveryZone[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < rawZones.length; i++) {
    const entry = rawZones[i];
    if (typeof entry !== 'object' || entry === null) continue;
    const rec = entry as Record<string, unknown>;
    const fb = fallback[i] ?? DEFAULT_DELIVERY_ZONES[0];
    const id =
      typeof rec.id === 'string' && rec.id.trim() ? rec.id.trim() : `zona-${i + 1}`;
    if (seen.has(id)) continue;
    seen.add(id);

    cleaned.push({
      id,
      label:
        typeof rec.label === 'string' && rec.label.trim() ? rec.label.trim() : fb.label,
      areas:
        typeof rec.areas === 'string' && rec.areas.trim() ? rec.areas.trim() : fb.areas,
      fee: toSafePositiveInt(rec.fee, fb.fee),
      minOrder: toSafePositiveInt(rec.minOrder, fb.minOrder),
      centerLat: toSafeNumber(rec.centerLat, fb.centerLat, -90, 90),
      centerLng: toSafeNumber(rec.centerLng, fb.centerLng, -180, 180),
    });
  }

  return cleaned.length > 0 ? cleaned : fallback;
}

export function sanitizeDeliveryConfig(
  raw: unknown,
  fallback: DeliveryConfig = DEFAULT_DELIVERY_CONFIG,
): DeliveryConfig {
  if (typeof raw !== 'object' || raw === null) return fallback;
  const rec = raw as Record<string, unknown>;
  return {
    originName:
      typeof rec.originName === 'string' && rec.originName.trim()
        ? rec.originName.trim()
        : fallback.originName,
    originLat: toSafeNumber(rec.originLat, fallback.originLat, -90, 90),
    originLng: toSafeNumber(rec.originLng, fallback.originLng, -180, 180),
    baseFare: toSafePositiveInt(rec.baseFare, fallback.baseFare),
    baseDistanceKm: toSafeNumber(rec.baseDistanceKm, fallback.baseDistanceKm, 0, 50),
    perKmRate: toSafePositiveInt(rec.perKmRate, fallback.perKmRate),
    zones: sanitizeDeliveryZones(rec.zones, fallback.zones),
  };
}

export function sanitizeStoreSettings(raw: unknown, fallback: StoreSettings): StoreSettings {
  if (typeof raw !== 'object' || raw === null) return fallback;
  const rec = raw as Record<string, unknown>;
  return {
    isOpen: typeof rec.isOpen === 'boolean' ? rec.isOpen : fallback.isOpen,
    openNotice:
      typeof rec.openNotice === 'string' && rec.openNotice.trim().length > 0
        ? rec.openNotice.trim()
        : fallback.openNotice,
    hoursLabel:
      typeof rec.hoursLabel === 'string' && rec.hoursLabel.trim().length > 0
        ? rec.hoursLabel.trim()
        : fallback.hoursLabel,
  };
}

export function safeReadSnapshot(defaults: StoreSnapshot): StoreSnapshot {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.snapshot);
    if (!raw) return defaults;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return defaults;
    const rec = parsed as Record<string, unknown>;

    return {
      menu: sanitizeMenuList(rec.menu, defaults.menu),
      storeSettings: sanitizeStoreSettings(rec.storeSettings, defaults.storeSettings),
      deliveryConfig: sanitizeDeliveryConfig(rec.deliveryConfig, defaults.deliveryConfig),
      updatedAt: toSafePositiveInt(rec.updatedAt, Date.now()),
    };
  } catch {
    return defaults;
  }
}

export function safeReadCart(menu: MenuItem[]): CartItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.cart);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const menuLookup: Record<string, MenuItem> = {};
    for (const m of menu) {
      menuLookup[m.id] = m;
    }

    const deduped: Record<string, CartItem> = {};

    for (const entry of parsed) {
      if (typeof entry !== 'object' || entry === null) continue;
      const rec = entry as Record<string, unknown>;
      const menuId = typeof rec.menuId === 'string' ? rec.menuId : '';
      const matched = menuLookup[menuId];
      if (!matched) continue;

      const qty = toSafePositiveInt(rec.qty, 0);
      if (qty <= 0) continue;

      const rawNote = typeof rec.note === 'string' ? rec.note.trim() : '';
      const note = rawNote.length > 0 ? rawNote : undefined;
      const key = `${menuId}::${note ?? ''}`;

      const existing = deduped[key];
      if (existing) {
        existing.qty = toSafePositiveInt(existing.qty + qty, existing.qty);
      } else {
        deduped[key] = {
          menuId: matched.id,
          name: matched.name,
          price: matched.price,
          qty,
          note,
        };
      }
    }

    return Object.values(deduped);
  } catch {
    try {
      window.localStorage.removeItem(STORAGE_KEYS.cart);
    } catch {
      // Ignore
    }
    return [];
  }
}

export function safeReadCustomerForm(fallback: CustomerCheckoutForm): CustomerCheckoutForm {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.customer);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return fallback;
    const rec = parsed as Record<string, unknown>;
    const locRaw =
      typeof rec.location === 'object' && rec.location !== null
        ? (rec.location as Record<string, unknown>)
        : {};

    const destLat =
      typeof locRaw.destLat === 'number' && Number.isFinite(locRaw.destLat)
        ? locRaw.destLat
        : null;
    const destLng =
      typeof locRaw.destLng === 'number' && Number.isFinite(locRaw.destLng)
        ? locRaw.destLng
        : null;

    const validSource =
      locRaw.distanceSource === 'map_pin' ||
      locRaw.distanceSource === 'gps_haversine' ||
      locRaw.distanceSource === 'zone_flat'
        ? locRaw.distanceSource
        : fallback.location.distanceSource;

    const pricingMode =
      locRaw.pricingMode === 'argo_map' || locRaw.pricingMode === 'zone_flat'
        ? locRaw.pricingMode
        : fallback.location.pricingMode;

    return {
      name: typeof rec.name === 'string' ? rec.name : fallback.name,
      phone: typeof rec.phone === 'string' ? rec.phone : fallback.phone,
      deliveryMethod:
        rec.deliveryMethod === 'pickup' || rec.deliveryMethod === 'delivery'
          ? rec.deliveryMethod
          : fallback.deliveryMethod,
      timeSlot:
        typeof rec.timeSlot === 'string' && rec.timeSlot.trim()
          ? rec.timeSlot
          : fallback.timeSlot,
      notes: typeof rec.notes === 'string' ? rec.notes : fallback.notes,
      location: {
        pricingMode,
        zoneId:
          typeof locRaw.zoneId === 'string' && locRaw.zoneId.trim()
            ? locRaw.zoneId
            : fallback.location.zoneId,
        address: typeof locRaw.address === 'string' ? locRaw.address : fallback.location.address,
        kecamatan:
          typeof locRaw.kecamatan === 'string' ? locRaw.kecamatan : fallback.location.kecamatan,
        destLat,
        destLng,
        distanceKm: toSafeNumber(locRaw.distanceKm, fallback.location.distanceKm, 0, 100),
        distanceSource: validSource,
      },
    };
  } catch {
    return fallback;
  }
}

export function safeReadOrders(): OrderRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.orders);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is OrderRecord =>
        typeof entry === 'object' &&
        entry !== null &&
        typeof (entry as Record<string, unknown>).id === 'string' &&
        typeof (entry as Record<string, unknown>).queueNo === 'string' &&
        Array.isArray((entry as Record<string, unknown>).items),
    );
  } catch {
    return [];
  }
}

export function readAdminSessionFlag(): boolean {
  try {
    return window.sessionStorage.getItem(STORAGE_KEYS.adminSession) === 'active';
  } catch {
    return false;
  }
}

export function writeAdminSessionFlag(active: boolean): void {
  try {
    if (active) {
      window.sessionStorage.setItem(STORAGE_KEYS.adminSession, 'active');
    } else {
      window.sessionStorage.removeItem(STORAGE_KEYS.adminSession);
    }
  } catch {
    // Ignore
  }
}

const ADMIN_TOKEN_KEY = 'chipburger_admin_token_v4';

export function readAdminSessionToken(): string | null {
  try {
    return window.sessionStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function writeAdminSessionToken(token: string | null): void {
  try {
    if (token) {
      window.sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
    } else {
      window.sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    }
  } catch {
    // Ignore
  }
}
