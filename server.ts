import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const DATA_DIR = path.resolve(__dirname, '.runtime-storage');
const DATA_FILE_PATH = path.join(DATA_DIR, 'chipburger-store.json');
const SECRET_FILE_PATH = path.join(DATA_DIR, '.session-secret');

function loadOrCreateSessionSecret(): string {
  const fromEnv = process.env.SESSION_SECRET?.trim();
  if (fromEnv) return fromEnv;
  try {
    if (fs.existsSync(SECRET_FILE_PATH)) {
      const existing = fs.readFileSync(SECRET_FILE_PATH, 'utf8').trim();
      if (existing.length >= 32) return existing;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(SECRET_FILE_PATH, generated, { mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

const SESSION_SECRET = loadOrCreateSessionSecret();

// Server-side scrypt verification digest for default store admin passcode when ADMIN_PASSWORD env is unset
const DEFAULT_PASSCODE_SALT = 'cb_admin_v1_banda_aceh';
const DEFAULT_PASSCODE_HASH =
  'ad3fc8296f58c76118c663ae4e035c2472c2fbfbd095a161dbe6734cc36cd892';

interface ServerMenuItem {
  id: string;
  code: string;
  name: string;
  price: number;
  ingredients: string[];
  tags: string[];
  isBestSeller: boolean;
  stock: number;
}

interface ServerStoreSettings {
  isOpen: boolean;
  openNotice: string;
  hoursLabel: string;
}

interface ServerDeliveryZone {
  id: string;
  label: string;
  areas: string;
  fee: number;
  minOrder: number;
  centerLat: number;
  centerLng: number;
}

interface ServerDeliveryConfig {
  originName: string;
  originLat: number;
  originLng: number;
  baseFare: number;
  baseDistanceKm: number;
  perKmRate: number;
  zones: ServerDeliveryZone[];
}

interface ServerOrderItem {
  menuId: string;
  name: string;
  qty: number;
  price: number;
  note?: string;
}

interface ServerOrder {
  id: string;
  queueNo: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  method: 'delivery' | 'pickup';
  pricingMode: 'argo_map' | 'zone_flat';
  zoneLabel: string;
  kecamatan: string;
  timeSlot: string;
  address: string;
  addressDetail?: string;
  distanceKm: number;
  mapsLink: string | null;
  routeLink: string | null;
  notes: string;
  items: ServerOrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  status: 'Menunggu' | 'Diproses' | 'Selesai';
  waText: string;
  waUrl: string;
}

interface ServerDatabase {
  menu: ServerMenuItem[];
  storeSettings: ServerStoreSettings;
  deliveryConfig: ServerDeliveryConfig;
  orders: ServerOrder[];
  updatedAt: number;
}

const DEFAULT_ZONES: ServerDeliveryZone[] = [
  {
    id: 'zona-1',
    label: 'Zona 1 — Sekitar Jaya Baru',
    areas: 'Lamjamee, Bitai, Ulee Pata, Punge Blang Cut, Lampoh Daya',
    fee: 0,
    minOrder: 0,
    centerLat: 5.5396,
    centerLng: 95.3015,
  },
  {
    id: 'zona-2',
    label: 'Zona 2 — Baiturrahman, Kuta Raja, Meuraxa',
    areas: 'Baiturrahman, Kuta Raja, Meuraxa',
    fee: 8000,
    minOrder: 0,
    centerLat: 5.5528,
    centerLng: 95.3175,
  },
  {
    id: 'zona-3',
    label: 'Zona 3 — Kuta Alam, Lueng Bata, Banda Raya',
    areas: 'Kuta Alam, Lueng Bata, Banda Raya',
    fee: 12000,
    minOrder: 0,
    centerLat: 5.5458,
    centerLng: 95.3315,
  },
  {
    id: 'zona-4',
    label: 'Zona 4 — Syiah Kuala, Ulee Kareng, Darussalam',
    areas: 'Syiah Kuala, Ulee Kareng, Darussalam',
    fee: 15000,
    minOrder: 0,
    centerLat: 5.5685,
    centerLng: 95.3622,
  },
];

const DEFAULT_DB: ServerDatabase = {
  menu: [
    {
      id: 'no-salad-burger',
      code: '01',
      name: 'NO SALAD BURGER',
      price: 27000,
      ingredients: ['Bun', 'Beef Patty', 'Chipsaus', 'Cheese Slice'],
      tags: ['no-salad'],
      isBestSeller: false,
      stock: 20,
    },
    {
      id: 'lo-burger',
      code: '02',
      name: 'LO BURGER',
      price: 32000,
      ingredients: [
        'Bun',
        'Beef Patty',
        'Chipsaus',
        'Lettuce',
        'Onion',
        'Pickle',
        'Cheese Slice',
        'Tomato',
      ],
      tags: ['bestseller'],
      isBestSeller: true,
      stock: 20,
    },
    {
      id: 'mushroom-burger',
      code: '03',
      name: 'MUSHROOM BURGER',
      price: 37000,
      ingredients: [
        'Bun',
        'Beef Patty',
        'Mushroom',
        'Chipsaus',
        'Lettuce',
        'Onion',
        'Pickle',
        'Cheese Slice',
        'Tomato',
      ],
      tags: ['mushroom'],
      isBestSeller: false,
      stock: 20,
    },
    {
      id: 'gourmet-burger',
      code: '04',
      name: 'GOURMET BURGER',
      price: 40000,
      ingredients: [
        'Bun',
        'Beef Patty',
        'Chipsaus',
        'Lettuce',
        'Onion',
        'Pickle',
        'Beef Slice',
        'Cheese Slice',
        'Tomato',
        'Egg Yolk',
      ],
      tags: ['bestseller'],
      isBestSeller: true,
      stock: 20,
    },
    {
      id: 'smoked-beef-burger',
      code: '05',
      name: 'SMOKED BEEF BURGER',
      price: 43000,
      ingredients: [
        'Bun',
        'Beef Patty',
        'Smoked Beef',
        'Chipsaus',
        'Lettuce',
        'Onion',
        'Pickle',
        'Cheese Slice',
        'Tomato',
      ],
      tags: ['smoked'],
      isBestSeller: false,
      stock: 20,
    },
    {
      id: 'cheese-burger',
      code: '06',
      name: 'CHEESE BURGER',
      price: 47000,
      ingredients: [
        'Bun',
        'Beef Patty',
        'Beef Slice',
        'Chipsaus',
        'Lettuce',
        'Onion',
        'Pickle',
        '2x Cheese Slice',
        'Extra Cheese Sauce',
        'Tomato',
      ],
      tags: ['double-cheese', 'bestseller'],
      isBestSeller: true,
      stock: 20,
    },
    {
      id: 'doubpat-burger',
      code: '07',
      name: 'DOUBPAT BURGER',
      price: 74000,
      ingredients: [
        'Bun',
        '2x Beef Patty',
        'Beef Slice',
        'Chipsaus',
        'Lettuce',
        'Onion',
        'Pickle',
        '2x Cheese Slice',
        'Extra Cheese Sauce',
        'Tomato',
      ],
      tags: ['double-cheese'],
      isBestSeller: false,
      stock: 20,
    },
  ],
  storeSettings: {
    isOpen: true,
    openNotice:
      'Open Order Setiap Hari · 11.00 – 21.30 WIB · Jaya Baru, Banda Aceh · Made Fresh to Order',
    hoursLabel: '11.00 – 21.30 WIB',
  },
  deliveryConfig: {
    originName: 'Dapur Chip Burger — Jaya Baru, Banda Aceh',
    originLat: 5.5396,
    originLng: 95.3015,
    baseFare: 5000,
    baseDistanceKm: 2,
    perKmRate: 2500,
    zones: DEFAULT_ZONES,
  },
  orders: [],
  updatedAt: 0,
};

function loadInitialDb(): ServerDatabase {
  const base = structuredClone(DEFAULT_DB);
  try {
    if (fs.existsSync(DATA_FILE_PATH)) {
      const raw = fs.readFileSync(DATA_FILE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<ServerDatabase>;
      if (parsed && typeof parsed === 'object') {
        if (Array.isArray(parsed.menu) && parsed.menu.length > 0) base.menu = parsed.menu;
        if (parsed.storeSettings) base.storeSettings = parsed.storeSettings;
        if (parsed.deliveryConfig) base.deliveryConfig = parsed.deliveryConfig;
        if (Array.isArray(parsed.orders)) base.orders = parsed.orders;
        if (typeof parsed.updatedAt === 'number' && parsed.updatedAt > 0) {
          base.updatedAt = parsed.updatedAt;
        }
      }
    }
  } catch {
    // Ignore read errors and fall back to defaults
  }
  return base;
}

function persistDbToDisk(state: ServerDatabase): void {
  try {
    fs.mkdirSync(path.dirname(DATA_FILE_PATH), { recursive: true });
    fs.writeFileSync(DATA_FILE_PATH, JSON.stringify(state, null, 2), 'utf8');
  } catch {
    // Ignore write errors on read-only filesystems
  }
}

const dbState: ServerDatabase = loadInitialDb();

function verifyAdminPassword(candidate: string): boolean {
  const trimmed = candidate.trim();
  if (!trimmed || trimmed.length > 64) return false;

  const envPassword = process.env.ADMIN_PASSWORD?.trim();
  if (envPassword) {
    const a = crypto.createHash('sha256').update(trimmed).digest();
    const b = crypto.createHash('sha256').update(envPassword).digest();
    return crypto.timingSafeEqual(a, b);
  }

  const derived = crypto.scryptSync(trimmed, DEFAULT_PASSCODE_SALT, 32);
  const expected = Buffer.from(DEFAULT_PASSCODE_HASH, 'hex');
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

function issueAdminToken(): string {
  const exp = Date.now() + 12 * 60 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ role: 'admin', exp })).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(authHeader: string | undefined): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [payload, providedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBufA = Buffer.from(providedSig);
  const sigBufB = Buffer.from(expectedSig);
  if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
    return false;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'admin' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function safeInt(val: unknown, fallback: number, min = 0, max = 10_000_000): number {
  const n = Number(val);
  if (!Number.isFinite(n) || Number.isNaN(n)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(n)));
}

function safeNum(val: unknown, fallback: number, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n) || Number.isNaN(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  // In-memory geocode cache (15 min TTL, max 300 entries) for instant repeat searches
  interface GeoResultItem {
    title: string;
    subtitle: string;
    category: string;
    displayName: string;
    lat: number;
    lng: number;
  }
  const geocodeCache = new Map<string, { expiresAt: number; results: GeoResultItem[] }>();
  const GEOCODE_CACHE_TTL_MS = 15 * 60 * 1000;

  function mapOsmCategory(rawType?: string, rawClass?: string): string {
    const t = `${rawType ?? ''} ${rawClass ?? ''}`.toLowerCase();
    if (t.includes('highway') || t.includes('road') || t.includes('residential') || t.includes('street'))
      return 'Jalan';
    if (t.includes('mosque') || t.includes('place_of_worship')) return 'Masjid';
    if (t.includes('hospital') || t.includes('clinic') || t.includes('pharmacy')) return 'Kesehatan';
    if (t.includes('university') || t.includes('college') || t.includes('school')) return 'Pendidikan';
    if (t.includes('hotel') || t.includes('guest_house')) return 'Hotel';
    if (t.includes('mall') || t.includes('supermarket') || t.includes('marketplace') || t.includes('shop'))
      return 'Belanja';
    if (t.includes('cafe') || t.includes('restaurant') || t.includes('fast_food')) return 'Kuliner';
    if (t.includes('village') || t.includes('suburb') || t.includes('quarter') || t.includes('neighbourhood'))
      return 'Gampong';
    if (t.includes('city') || t.includes('town') || t.includes('district') || t.includes('boundary'))
      return 'Area';
    return 'Lokasi';
  }

  function expandIndonesianKeywords(input: string): string {
    return input
      .replace(/\b(no|nomor|nmr)\.?\s*[a-z0-9/-]+/gi, ' ')
      .replace(/\b(rt|rw)\.?\s*\d+/gi, ' ')
      .replace(/\b(jln|jl)\.?\s+/gi, 'Jalan ')
      .replace(/\b(gp)\.?\s+/gi, 'Gampong ')
      .replace(/\b(lr|lrg)\.?\s+/gi, 'Lorong ')
      .replace(/\b(gg)\.?\s+/gi, 'Gang ')
      .replace(/\b(simp)\.?\s+/gi, 'Simpang ')
      .replace(/\b(rsza|rsudza)\b/gi, 'RSUD Zainoel Abidin')
      .replace(/\b(unsyiah|usk)\b/gi, 'Universitas Syiah Kuala')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function haversineApproxKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  // Public: Fast 100% Free Hybrid Photon (Komoot OSM) + Nominatim forward geocode biased to Banda Aceh
  app.get('/api/geocode/search', async (req, res) => {
    const rawQ = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 140) : '';
    if (rawQ.length < 2) {
      res.json({ ok: true, results: [] });
      return;
    }

    const expanded = expandIndonesianKeywords(rawQ) || rawQ;
    const cacheKey = expanded.toLowerCase();
    const cached = geocodeCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json({ ok: true, results: cached.results });
      return;
    }

    const queryWithCity = expanded.toLowerCase().includes('banda aceh')
      ? expanded
      : `${expanded}, Banda Aceh`;

    // 1. Free Photon Komoot (fast fuzzy prefix search-as-you-type, no API key)
    const fetchPhoton = async (): Promise<GeoResultItem[]> => {
      const url = new URL('https://photon.komoot.io/api/');
      url.searchParams.set('q', expanded);
      url.searchParams.set('lat', '5.5483');
      url.searchParams.set('lon', '95.3238');
      url.searchParams.set('limit', '8');
      url.searchParams.set('bbox', '95.18,5.40,95.52,5.68');

      const upstream = await fetch(url.toString(), {
        headers: {
          'User-Agent': 'ChipBurgerBandaAcehOrderApp/1.0',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(3500),
      });
      if (!upstream.ok) return [];

      const json = (await upstream.json()) as {
        features?: Array<{
          geometry?: { coordinates?: [number, number] };
          properties?: {
            name?: string;
            street?: string;
            housenumber?: string;
            district?: string;
            locality?: string;
            city?: string;
            county?: string;
            state?: string;
            postcode?: string;
            osm_value?: string;
            osm_key?: string;
          };
        }>;
      };

      const items: GeoResultItem[] = [];
      for (const feat of json.features ?? []) {
        const coords = feat.geometry?.coordinates;
        const p = feat.properties;
        if (!coords || !p) continue;
        const lng = Number(coords[0]);
        const lat = Number(coords[1]);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

        const streetFull = p.street
          ? p.housenumber
            ? `${p.street} No. ${p.housenumber}`
            : p.street
          : '';
        const title = (p.name || streetFull || p.district || '').trim();
        if (!title) continue;

        const subParts = [
          p.name && streetFull && streetFull !== p.name ? streetFull : '',
          p.locality && p.locality !== title ? p.locality : '',
          p.district && p.district !== title ? p.district : '',
          p.city || p.county || 'Banda Aceh',
          p.postcode || '',
        ].filter(Boolean);

        const subtitle = Array.from(new Set(subParts)).join(', ');
        const displayName = subtitle ? `${title}, ${subtitle}` : title;

        items.push({
          title: title.slice(0, 100),
          subtitle: subtitle.slice(0, 140),
          category: mapOsmCategory(p.osm_value, p.osm_key),
          displayName: displayName.slice(0, 220),
          lat,
          lng,
        });
      }
      return items;
    };

    // 2. Free OpenStreetMap Nominatim (rich structured Indonesian address details, no API key)
    const fetchNominatim = async (): Promise<GeoResultItem[]> => {
      const url = new URL('https://nominatim.openstreetmap.org/search');
      url.searchParams.set('q', queryWithCity);
      url.searchParams.set('format', 'jsonv2');
      url.searchParams.set('addressdetails', '1');
      url.searchParams.set('limit', '6');
      url.searchParams.set('countrycodes', 'id');
      url.searchParams.set('viewbox', '95.18,5.68,95.52,5.40');
      url.searchParams.set('bounded', '1');
      url.searchParams.set('accept-language', 'id');

      const upstream = await fetch(url.toString(), {
        headers: {
          'User-Agent': 'ChipBurgerBandaAcehOrderApp/1.0 (https://chipburger-order-web.vercel.app)',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(4500),
      });
      if (!upstream.ok) return [];

      const raw = (await upstream.json()) as Array<{
        name?: string;
        display_name?: string;
        lat?: string;
        lon?: string;
        type?: string;
        category?: string;
        address?: {
          road?: string;
          house_number?: string;
          neighbourhood?: string;
          suburb?: string;
          village?: string;
          city_district?: string;
          city?: string;
          town?: string;
          county?: string;
          postcode?: string;
        };
      }>;

      const items: GeoResultItem[] = [];
      for (const item of Array.isArray(raw) ? raw : []) {
        const lat = Number(item.lat);
        const lng = Number(item.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

        const a = item.address ?? {};
        const roadFull = a.road
          ? a.house_number
            ? `${a.road} No. ${a.house_number}`
            : a.road
          : '';
        const fallbackTitle = String(item.display_name ?? '').split(',')[0]?.trim() ?? '';
        const title = (item.name || roadFull || fallbackTitle).trim();
        if (!title) continue;

        const subParts = [
          roadFull && roadFull !== title ? roadFull : '',
          a.neighbourhood && a.neighbourhood !== title ? a.neighbourhood : '',
          a.village && a.village !== title ? a.village : '',
          a.suburb && a.suburb !== title ? a.suburb : '',
          a.city_district && a.city_district !== title ? `Kec. ${a.city_district}` : '',
          a.city || a.town || a.county || 'Banda Aceh',
          a.postcode || '',
        ].filter(Boolean);

        const subtitle = Array.from(new Set(subParts)).join(', ');
        const displayName = subtitle ? `${title}, ${subtitle}` : title;

        items.push({
          title: title.slice(0, 100),
          subtitle: subtitle.slice(0, 140),
          category: mapOsmCategory(item.type, item.category),
          displayName: displayName.slice(0, 220),
          lat,
          lng,
        });
      }
      return items;
    };

    try {
      const [photonRes, nominatimRes] = await Promise.allSettled([
        fetchPhoton(),
        fetchNominatim(),
      ]);

      const combined: GeoResultItem[] = [
        ...(photonRes.status === 'fulfilled' ? photonRes.value : []),
        ...(nominatimRes.status === 'fulfilled' ? nominatimRes.value : []),
      ];

      // Deduplicate by ~70m proximity or identical title+subtitle, and prioritize Banda Aceh core
      const deduped: GeoResultItem[] = [];
      for (const candidate of combined) {
        const distFromBna = haversineApproxKm(5.5483, 95.3238, candidate.lat, candidate.lng);
        if (distFromBna > 30) continue; // Keep within Banda Aceh & greater Aceh Besar delivery radius

        const isDup = deduped.some(
          (existing) =>
            existing.title.toLowerCase() === candidate.title.toLowerCase() &&
            haversineApproxKm(existing.lat, existing.lng, candidate.lat, candidate.lng) < 0.12,
        );
        if (!isDup) {
          deduped.push(candidate);
        }
      }

      const finalResults = deduped.slice(0, 8);

      if (geocodeCache.size >= 300) {
        const firstKey = geocodeCache.keys().next().value;
        if (firstKey) geocodeCache.delete(firstKey);
      }
      geocodeCache.set(cacheKey, {
        expiresAt: Date.now() + GEOCODE_CACHE_TTL_MS,
        results: finalResults,
      });

      res.json({ ok: true, results: finalResults });
    } catch {
      res.json({ ok: true, results: [] });
    }
  });

  // Public: Free OpenStreetMap Nominatim reverse geocode (lat, lng -> clean Indonesian street + gampong address)
  app.get('/api/geocode/reverse', async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      res.status(400).json({ ok: false, address: null });
      return;
    }

    try {
      const url = new URL('https://nominatim.openstreetmap.org/reverse');
      url.searchParams.set('lat', lat.toFixed(6));
      url.searchParams.set('lon', lng.toFixed(6));
      url.searchParams.set('format', 'jsonv2');
      url.searchParams.set('addressdetails', '1');
      url.searchParams.set('zoom', '18');
      url.searchParams.set('accept-language', 'id');

      const upstream = await fetch(url.toString(), {
        headers: {
          'User-Agent': 'ChipBurgerBandaAcehOrderApp/1.0 (https://chipburger-order-web.vercel.app)',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(4500),
      });

      if (!upstream.ok) {
        res.json({ ok: true, address: null });
        return;
      }

      const data = (await upstream.json()) as {
        name?: string;
        display_name?: string;
        address?: {
          road?: string;
          house_number?: string;
          neighbourhood?: string;
          village?: string;
          suburb?: string;
          city_district?: string;
          city?: string;
          town?: string;
          county?: string;
        };
      };

      const a = data.address ?? {};
      const roadPart = a.road
        ? a.house_number
          ? `${a.road} No. ${a.house_number}`
          : a.road
        : '';
      const cleanParts = [
        data.name && data.name !== roadPart ? data.name : '',
        roadPart,
        a.neighbourhood || a.village || a.suburb || '',
        a.city_district ? `Kec. ${a.city_district}` : '',
        a.city || a.town || a.county || '',
      ].filter(Boolean);

      const formatted =
        cleanParts.length >= 2
          ? Array.from(new Set(cleanParts)).join(', ')
          : typeof data.display_name === 'string'
            ? data.display_name.trim()
            : '';

      res.json({
        ok: true,
        address: formatted ? formatted.slice(0, 220) : null,
      });
    } catch {
      res.json({ ok: true, address: null });
    }
  });

  // Public: Fetch live store snapshot (menu, stock, storeSettings, deliveryConfig + zones)
  app.get('/api/store', (_req, res) => {
    res.json({
      menu: dbState.menu,
      storeSettings: dbState.storeSettings,
      deliveryConfig: dbState.deliveryConfig,
      updatedAt: dbState.updatedAt,
    });
  });

  // Admin authentication
  app.post('/api/admin/login', (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!verifyAdminPassword(password)) {
      res.status(401).json({ ok: false, error: 'Password admin tidak sesuai.' });
      return;
    }
    const token = issueAdminToken();
    res.json({ ok: true, token });
  });

  // Admin-protected: Update centralized store snapshot (Menu CRUD, Stock, Origin, Argo, 4 Zones)
  app.put('/api/admin/store', (req, res) => {
    if (!verifyAdminToken(req.headers.authorization)) {
      res.status(401).json({ ok: false, error: 'Sesi admin tidak valid.' });
      return;
    }

    const body = req.body as Partial<ServerDatabase> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ ok: false, error: 'Payload tidak valid.' });
      return;
    }

    if (Array.isArray(body.menu) && body.menu.length > 0 && body.menu.length <= 50) {
      const sanitizedMenu: ServerMenuItem[] = [];
      const seen = new Set<string>();
      for (const raw of body.menu) {
        if (!raw || typeof raw !== 'object') continue;
        const id = typeof raw.id === 'string' ? raw.id.trim().slice(0, 80) : '';
        const name = typeof raw.name === 'string' ? raw.name.trim().toUpperCase().slice(0, 80) : '';
        if (!id || !name || seen.has(id)) continue;
        seen.add(id);

        const ingredients = Array.isArray(raw.ingredients)
          ? raw.ingredients
              .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
              .map((x) => x.trim().slice(0, 60))
              .slice(0, 20)
          : [];

        const tags = Array.isArray(raw.tags)
          ? raw.tags
              .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
              .map((t) => t.trim().slice(0, 30))
              .slice(0, 10)
          : [];

        sanitizedMenu.push({
          id,
          code:
            typeof raw.code === 'string' && raw.code.trim()
              ? raw.code.trim().slice(0, 6)
              : String(sanitizedMenu.length + 1).padStart(2, '0'),
          name,
          price: safeInt(raw.price, 25000, 1000, 5_000_000),
          ingredients: ingredients.length > 0 ? ingredients : ['Bun', 'Beef Patty', 'Chipsaus'],
          tags,
          isBestSeller: Boolean(raw.isBestSeller || tags.includes('bestseller')),
          stock: safeInt(raw.stock, 0, 0, 9999),
        });
      }
      if (sanitizedMenu.length > 0) {
        dbState.menu = sanitizedMenu;
      }
    }

    if (body.storeSettings && typeof body.storeSettings === 'object') {
      const s = body.storeSettings;
      dbState.storeSettings = {
        isOpen: typeof s.isOpen === 'boolean' ? s.isOpen : dbState.storeSettings.isOpen,
        openNotice:
          typeof s.openNotice === 'string' && s.openNotice.trim()
            ? s.openNotice.trim().slice(0, 240)
            : dbState.storeSettings.openNotice,
        hoursLabel:
          typeof s.hoursLabel === 'string' && s.hoursLabel.trim()
            ? s.hoursLabel.trim().slice(0, 60)
            : dbState.storeSettings.hoursLabel,
      };
    }

    if (body.deliveryConfig && typeof body.deliveryConfig === 'object') {
      const d = body.deliveryConfig;
      let sanitizedZones = dbState.deliveryConfig.zones;
      if (Array.isArray(d.zones) && d.zones.length > 0 && d.zones.length <= 20) {
        const nextZones: ServerDeliveryZone[] = [];
        const seenZones = new Set<string>();
        for (let i = 0; i < d.zones.length; i++) {
          const z = d.zones[i];
          if (!z || typeof z !== 'object') continue;
          const fb = DEFAULT_ZONES[i] ?? DEFAULT_ZONES[0];
          const id =
            typeof z.id === 'string' && z.id.trim()
              ? z.id.trim().slice(0, 40)
              : `zona-${i + 1}`;
          if (seenZones.has(id)) continue;
          seenZones.add(id);
          nextZones.push({
            id,
            label:
              typeof z.label === 'string' && z.label.trim()
                ? z.label.trim().slice(0, 120)
                : fb.label,
            areas:
              typeof z.areas === 'string' && z.areas.trim()
                ? z.areas.trim().slice(0, 200)
                : fb.areas,
            fee: safeInt(z.fee, fb.fee, 0, 500_000),
            minOrder: safeInt(z.minOrder, fb.minOrder, 0, 5_000_000),
            centerLat: safeNum(z.centerLat, fb.centerLat, -90, 90),
            centerLng: safeNum(z.centerLng, fb.centerLng, -180, 180),
          });
        }
        if (nextZones.length > 0) {
          sanitizedZones = nextZones;
        }
      }

      dbState.deliveryConfig = {
        originName:
          typeof d.originName === 'string' && d.originName.trim()
            ? d.originName.trim().slice(0, 120)
            : dbState.deliveryConfig.originName,
        originLat: safeNum(d.originLat, dbState.deliveryConfig.originLat, -90, 90),
        originLng: safeNum(d.originLng, dbState.deliveryConfig.originLng, -180, 180),
        baseFare: safeInt(d.baseFare, dbState.deliveryConfig.baseFare, 0, 500_000),
        baseDistanceKm: safeNum(
          d.baseDistanceKm,
          dbState.deliveryConfig.baseDistanceKm,
          0,
          50,
        ),
        perKmRate: safeInt(d.perKmRate, dbState.deliveryConfig.perKmRate, 0, 200_000),
        zones: sanitizedZones,
      };
    }

    dbState.updatedAt = Date.now();
    persistDbToDisk(dbState);
    res.json({
      ok: true,
      menu: dbState.menu,
      storeSettings: dbState.storeSettings,
      deliveryConfig: dbState.deliveryConfig,
      updatedAt: dbState.updatedAt,
    });
  });

  // Public: Record customer order & atomically deduct stock on server
  app.post('/api/orders', (req, res) => {
    const order = req.body as Partial<ServerOrder> | undefined;
    if (!order || !Array.isArray(order.items) || order.items.length === 0) {
      res.status(400).json({ ok: false, error: 'Item pesanan tidak boleh kosong.' });
      return;
    }

    const requestedById = new Map<string, number>();
    for (const item of order.items) {
      if (!item || typeof item.menuId !== 'string') continue;
      const qty = safeInt(item.qty, 0, 0, 999);
      if (qty > 0) {
        requestedById.set(item.menuId, (requestedById.get(item.menuId) ?? 0) + qty);
      }
    }

    for (const [menuId, qty] of requestedById.entries()) {
      const target = dbState.menu.find((m) => m.id === menuId);
      if (!target || target.stock < qty) {
        res.status(409).json({
          ok: false,
          error: `Stok ${target?.name ?? 'menu'} tidak mencukupi.`,
        });
        return;
      }
    }

    // Deduct stock atomically
    dbState.menu = dbState.menu.map((item) => {
      const used = requestedById.get(item.id) ?? 0;
      return used > 0 ? { ...item, stock: Math.max(0, item.stock - used) } : item;
    });

    const sanitizedOrder: ServerOrder = {
      id: typeof order.id === 'string' ? order.id.slice(0, 64) : `${Date.now()}`,
      queueNo: typeof order.queueNo === 'string' ? order.queueNo.slice(0, 20) : '#CB-001',
      createdAt:
        typeof order.createdAt === 'string'
          ? order.createdAt.slice(0, 60)
          : new Date().toLocaleString('id-ID'),
      customerName:
        typeof order.customerName === 'string' ? order.customerName.trim().slice(0, 80) : 'Pelanggan',
      customerPhone:
        typeof order.customerPhone === 'string' ? order.customerPhone.trim().slice(0, 25) : '',
      method: order.method === 'pickup' ? 'pickup' : 'delivery',
      pricingMode: order.pricingMode === 'zone_flat' ? 'zone_flat' : 'argo_map',
      zoneLabel: typeof order.zoneLabel === 'string' ? order.zoneLabel.slice(0, 120) : '',
      kecamatan: typeof order.kecamatan === 'string' ? order.kecamatan.slice(0, 120) : '',
      timeSlot: typeof order.timeSlot === 'string' ? order.timeSlot.slice(0, 100) : '',
      address: typeof order.address === 'string' ? order.address.slice(0, 300) : '',
      addressDetail:
        typeof order.addressDetail === 'string' && order.addressDetail.trim()
          ? order.addressDetail.trim().slice(0, 200)
          : undefined,
      distanceKm: safeNum(order.distanceKm, 0, 0, 100),
      mapsLink:
        typeof order.mapsLink === 'string' && order.mapsLink.startsWith('https://')
          ? order.mapsLink.slice(0, 300)
          : null,
      routeLink:
        typeof order.routeLink === 'string' && order.routeLink.startsWith('https://')
          ? order.routeLink.slice(0, 300)
          : null,
      notes: typeof order.notes === 'string' ? order.notes.slice(0, 250) : '',
      items: order.items.slice(0, 40).map((i) => ({
        menuId: String(i.menuId ?? '').slice(0, 80),
        name: String(i.name ?? '').slice(0, 80),
        qty: safeInt(i.qty, 1, 1, 999),
        price: safeInt(i.price, 0, 0, 5_000_000),
        note: typeof i.note === 'string' ? i.note.slice(0, 140) : undefined,
      })),
      subtotal: safeInt(order.subtotal, 0),
      shippingFee: safeInt(order.shippingFee, 0),
      total: safeInt(order.total, 0),
      status: 'Menunggu',
      waText: typeof order.waText === 'string' ? order.waText.slice(0, 4000) : '',
      waUrl:
        typeof order.waUrl === 'string' && order.waUrl.startsWith('https://wa.me/')
          ? order.waUrl.slice(0, 6000)
          : '',
    };

    dbState.orders = [sanitizedOrder, ...dbState.orders].slice(0, 200);
    dbState.updatedAt = Date.now();
    persistDbToDisk(dbState);
    res.status(201).json({ ok: true, order: sanitizedOrder, updatedAt: dbState.updatedAt });
  });

  // Admin-protected: List orders
  app.get('/api/admin/orders', (req, res) => {
    if (!verifyAdminToken(req.headers.authorization)) {
      res.status(401).json({ ok: false, error: 'Sesi admin tidak valid.' });
      return;
    }
    res.json({ ok: true, orders: dbState.orders });
  });

  // Admin-protected: Update order status
  app.patch('/api/admin/orders/:id', (req, res) => {
    if (!verifyAdminToken(req.headers.authorization)) {
      res.status(401).json({ ok: false, error: 'Sesi admin tidak valid.' });
      return;
    }
    const status = req.body?.status;
    if (status !== 'Menunggu' && status !== 'Diproses' && status !== 'Selesai') {
      res.status(400).json({ ok: false, error: 'Status pesanan tidak valid.' });
      return;
    }
    const orderId = req.params.id;
    dbState.orders = dbState.orders.map((o) => (o.id === orderId ? { ...o, status } : o));
    persistDbToDisk(dbState);
    res.json({ ok: true });
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Chip Burger fullstack server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
