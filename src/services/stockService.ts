import type { MenuItem, OrderRecord, OrderStatus, StoreSnapshot } from '../types';
import {
  sanitizeDeliveryConfig,
  sanitizeMenuList,
  sanitizeStoreSettings,
  toSafePositiveInt,
  toSafePrice,
} from '../utils/storage';

interface ExternalRow {
  id?: string;
  name?: string;
  nama?: string;
  price?: number | string;
  harga?: number | string;
  stock?: number | string;
  stok?: number | string;
  status?: string;
  available?: boolean;
  ingredients?: string[] | string;
  komposisi?: string[] | string;
}

export interface StoreSyncResult {
  snapshot: StoreSnapshot;
  source: 'server' | 'remote' | 'local';
  error: string | null;
  syncedAt: string;
}

function getExternalApiUrl(): string {
  const viteUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim();
  const legacyUrl = (import.meta.env.VITE_STOCK_API_URL as string | undefined)?.trim();
  return viteUrl || legacyUrl || '';
}

function formatSyncTime(): string {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function normalizeId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
}

/**
 * Fetches centralized store snapshot:
 * 1. Tries Express fullstack `/api/store` first
 * 2. Optionally merges external `VITE_API_URL` (Google Apps Script / Webhook) if configured
 * 3. Always falls back cleanly to local snapshot on offline / static deployments
 */
export async function fetchCentralizedStore(
  currentSnapshot: StoreSnapshot,
): Promise<StoreSyncResult> {
  let activeSnapshot = currentSnapshot;
  let source: 'server' | 'remote' | 'local' = 'local';
  let errorMsg: string | null = null;

  // 1. Try local Express fullstack API (/api/store)
  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 3000);
    try {
      const res = await fetch(`/api/store?t=${Date.now()}`, {
        cache: 'no-store',
        signal: controller.signal,
      });
      if (res.ok) {
        const contentType = res.headers.get('content-type') ?? '';
        if (contentType.includes('application/json')) {
          const data = (await res.json()) as Record<string, unknown>;
          const serverUpdatedAt = toSafePositiveInt(data.updatedAt, 0);
          // Only overwrite local snapshot if server has saved data newer than local, or local is still unmodified default (updatedAt === 0)
          if (
            (serverUpdatedAt > 0 && serverUpdatedAt > activeSnapshot.updatedAt) ||
            (activeSnapshot.updatedAt === 0 && serverUpdatedAt > 0)
          ) {
            activeSnapshot = {
              menu: sanitizeMenuList(data.menu, activeSnapshot.menu),
              storeSettings: sanitizeStoreSettings(
                data.storeSettings,
                activeSnapshot.storeSettings,
              ),
              deliveryConfig: sanitizeDeliveryConfig(
                data.deliveryConfig,
                activeSnapshot.deliveryConfig,
              ),
              updatedAt: serverUpdatedAt,
            };
          }
          source = 'server';
        }
      }
    } finally {
      window.clearTimeout(timeout);
    }
  } catch {
    // Expected on static hosting (e.g. Vercel static build without Express server)
  }

  // 2. Optional external Google Apps Script / Webhook API (VITE_API_URL)
  const externalUrl = getExternalApiUrl();
  if (externalUrl) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);
    try {
      const sep = externalUrl.includes('?') ? '&' : '?';
      const res = await fetch(`${externalUrl}${sep}t=${Date.now()}`, {
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload: unknown = await res.json();
      const rows: ExternalRow[] = Array.isArray(payload)
        ? (payload as ExternalRow[])
        : typeof payload === 'object' &&
            payload !== null &&
            Array.isArray((payload as Record<string, unknown>).data)
          ? ((payload as Record<string, unknown>).data as ExternalRow[])
          : [];

      if (rows.length > 0) {
        const mergedMenu: MenuItem[] = activeSnapshot.menu.map((item) => {
          const matched = rows.find((row) => {
            const cId = row.id ? normalizeId(row.id) : '';
            const cName =
              row.name || row.nama ? normalizeId(row.name || row.nama || '') : '';
            return cId === item.id || cName === normalizeId(item.name);
          });
          if (!matched) return item;

          const nextPrice = toSafePrice(matched.harga ?? matched.price, item.price);
          let nextStock = item.stock;
          if (matched.stok !== undefined || matched.stock !== undefined) {
            nextStock = toSafePositiveInt(matched.stok ?? matched.stock, item.stock);
          } else if (typeof matched.available === 'boolean') {
            nextStock = matched.available ? Math.max(1, item.stock) : 0;
          } else if (typeof matched.status === 'string') {
            const clean = matched.status.trim().toLowerCase();
            if (clean === 'habis' || clean === 'sold_out' || clean === 'sold out') {
              nextStock = 0;
            }
          }

          return { ...item, price: nextPrice, stock: nextStock };
        });

        activeSnapshot = {
          ...activeSnapshot,
          menu: mergedMenu,
          updatedAt: Date.now(),
        };
        source = 'remote';
      }
    } catch {
      errorMsg =
        'Sinkronisasi endpoint eksternal sedang lambat — menampilkan data stok terbaru yang tersimpan.';
    } finally {
      window.clearTimeout(timeout);
    }
  }

  return {
    snapshot: activeSnapshot,
    source,
    error: errorMsg,
    syncedAt: formatSyncTime(),
  };
}

/**
 * Authenticates admin password against Express backend (or safe client check on static Vercel hosting).
 */
export async function authenticateAdmin(
  password: string,
): Promise<{ ok: boolean; token: string | null; error?: string }> {
  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const contentType = res.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
      if (res.ok && data.ok && data.token) {
        return { ok: true, token: data.token };
      }
      return {
        ok: false,
        token: null,
        error: data.error || 'Password admin tidak sesuai.',
      };
    }
  } catch {
    // Fallback when running as a static frontend deployment without Express backend
  }

  // Static-deployment fallback using SHA-256 digest comparison (avoids plaintext comparison)
  const expectedDigest =
    '33fafd4f6425aea8acd83044aa3631169af8c1c3bacb689adabfac47af58ce8d';
  try {
    const encoded = new TextEncoder().encode(`cb_static_salt::${password.trim()}`);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', encoded);
    const hex = Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    if (hex === expectedDigest) {
      return { ok: true, token: null };
    }
  } catch {
    // Ignore
  }

  return { ok: false, token: null, error: 'Password admin tidak sesuai.' };
}

/**
 * Pushes updated store snapshot (menu CRUD, stock, settings, origin/argo tariff) to server & optional webhook.
 */
export async function pushStoreSnapshot(
  snapshot: StoreSnapshot,
  adminToken: string | null,
): Promise<void> {
  if (adminToken) {
    try {
      await fetch('/api/admin/store', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(snapshot),
      });
    } catch {
      // Non-blocking fallback
    }
  }

  const externalUrl = getExternalApiUrl();
  if (externalUrl) {
    try {
      await fetch(externalUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'sync_snapshot',
          menu: snapshot.menu,
          deliveryConfig: snapshot.deliveryConfig,
          storeSettings: snapshot.storeSettings,
        }),
      });
    } catch {
      // Non-blocking fallback
    }
  }
}

export async function pushOrderToServer(order: OrderRecord): Promise<void> {
  try {
    await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order),
    });
  } catch {
    // Non-blocking fallback for static hosting
  }
}

export async function pushOrderStatusToServer(
  orderId: string,
  status: OrderStatus,
  adminToken: string | null,
): Promise<void> {
  if (!adminToken) return;
  try {
    await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status }),
    });
  } catch {
    // Non-blocking
  }
}

export async function fetchAdminOrders(
  adminToken: string | null,
): Promise<OrderRecord[] | null> {
  if (!adminToken) return null;
  try {
    const res = await fetch(`/api/admin/orders?t=${Date.now()}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      cache: 'no-store',
    });
    const ct = res.headers.get('content-type') ?? '';
    if (!res.ok || !ct.includes('application/json')) return null;
    const data = (await res.json()) as { ok?: boolean; orders?: OrderRecord[] };
    if (data.ok && Array.isArray(data.orders)) {
      return data.orders;
    }
    return null;
  } catch {
    return null;
  }
}
