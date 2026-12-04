import type {
  DeliveryConfig,
  DeliveryLocationState,
  DeliveryMethod,
  DeliveryPricingMode,
  MenuItem,
  OrderRecord,
  StoreSettings,
} from '../types';
import { computeDeliveryQuote } from '../utils/delivery';

export const WA_TARGET_NUMBER = '6282284362199';
export const WA_DISPLAY_NUMBER = '0822-8436-2199';
export const INSTAGRAM_HANDLE = '@chipburger_id';
export const INSTAGRAM_URL = 'https://instagram.com/chipburger_id';

export const TIME_SLOTS: string[] = [
  'Kirim / Ambil Sekarang (Estimasi ± 20–30 Menit)',
  'Jadwal Siang (12.00 – 14.00 WIB)',
  'Jadwal Sore (16.00 – 18.00 WIB)',
  'Jadwal Malam (19.00 – 21.00 WIB)',
];

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  isOpen: true,
  openNotice:
    'Open Order Setiap Hari · 11.00 – 21.30 WIB · Jaya Baru, Banda Aceh · Made Fresh to Order',
  hoursLabel: '11.00 – 21.30 WIB',
};

// 100% akurat sesuai poster resmi Chip Burger dengan stok awal masing-masing 20
export const INITIAL_MENU: MenuItem[] = [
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
];

export function safePositiveInt(value: unknown, fallback = 0): number {
  const num = Number(value);
  if (!Number.isFinite(num) || Number.isNaN(num)) return fallback;
  return Math.max(0, Math.floor(num));
}

export function formatIDR(amount: number): string {
  const safe = Number.isFinite(amount) && !Number.isNaN(amount) ? Math.max(0, amount) : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatShortPrice(amount: number): string {
  const safe = Number.isFinite(amount) && !Number.isNaN(amount) ? Math.max(0, amount) : 0;
  return `${Math.round(safe / 1000)}K`;
}

export function calculateOrderTotals(
  items: Array<{ price: number; qty: number }>,
  method: DeliveryMethod,
  location: DeliveryLocationState,
  deliveryConfig: DeliveryConfig,
): {
  itemCount: number;
  subtotal: number;
  shippingFee: number;
  minOrder: number;
  total: number;
  shippingLabel: string;
} {
  let itemCount = 0;
  let subtotal = 0;

  for (const item of items) {
    const qty = safePositiveInt(item.qty, 0);
    const price = safePositiveInt(item.price, 0);
    itemCount += qty;
    subtotal += qty * price;
  }

  if (itemCount === 0 || method === 'pickup') {
    return {
      itemCount,
      subtotal,
      shippingFee: 0,
      minOrder: 0,
      total: subtotal,
      shippingLabel: 'Ambil Sendiri (Pick Up)',
    };
  }

  const quote = computeDeliveryQuote(location, deliveryConfig);
  return {
    itemCount,
    subtotal,
    shippingFee: quote.shippingFee,
    minOrder: quote.minOrder,
    total: subtotal + quote.shippingFee,
    shippingLabel: quote.label,
  };
}

export function buildWhatsAppReceipt(params: {
  queueNo: string;
  customerName: string;
  customerPhone: string;
  method: DeliveryMethod;
  pricingMode: DeliveryPricingMode;
  zoneLabel: string;
  kecamatan: string;
  timeSlot: string;
  address: string;
  distanceKm: number;
  mapsLink: string | null;
  routeLink: string | null;
  notes: string;
  items: OrderRecord['items'];
  subtotal: number;
  shippingFee: number;
  total: number;
}): { waText: string; waUrl: string } {
  const dateStr = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const lines: string[] = [
    `*FORM ORDER CHIP BURGER (${INSTAGRAM_HANDLE})*`,
    `★ 100% ORIGINAL BEEF PATTY ★`,
    `--------------------------------`,
    `No. Antrean : *${params.queueNo}*`,
    `Tanggal     : ${dateStr}`,
    `--------------------------------`,
    `*DATA PEMESAN*`,
    `- Nama      : *${params.customerName}*`,
    `- WhatsApp  : *${params.customerPhone}*`,
    `- Metode    : *${params.method === 'delivery' ? 'Diantar Kurir Chip Burger (Self-Delivery)' : 'Ambil Sendiri (Pick Up)'}*`,
    `- Waktu     : *${params.timeSlot}*`,
  ];

  if (params.method === 'delivery') {
    if (params.pricingMode === 'zone_flat') {
      lines.push(`- Zona Antar: *${params.zoneLabel}*`);
    } else {
      lines.push(`- Jarak Pin : *${params.distanceKm.toFixed(1)} km* (Argo Peta/GPS)`);
    }
    if (params.kecamatan) {
      lines.push(`- Area      : *${params.kecamatan}*`);
    }
    lines.push(`- Alamat    : *${params.address}*`);
    if (params.routeLink) {
      lines.push(`- Rute Kurir: ${params.routeLink}`);
    }
  }

  if (params.notes) {
    lines.push(`- Catatan   : _${params.notes}_`);
  }

  lines.push(`--------------------------------`);
  lines.push(`*RINCIAN PESANAN*`);

  params.items.forEach((item, index) => {
    const qty = safePositiveInt(item.qty, 1);
    const lineTotal = qty * safePositiveInt(item.price, 0);
    const notePart = item.note ? ` (Catatan: ${item.note})` : '';
    lines.push(
      `${index + 1}. *${item.name}* x${qty} = *${formatIDR(lineTotal)}*${notePart}`,
    );
  });

  const totalQty = params.items.reduce((acc, i) => acc + safePositiveInt(i.qty, 0), 0);

  lines.push(`--------------------------------`);
  lines.push(`Jumlah Item : ${totalQty} pcs`);
  lines.push(`Subtotal    : ${formatIDR(params.subtotal)}`);
  if (params.method === 'delivery') {
    const ongkirText =
      params.shippingFee === 0
        ? 'GRATIS (Rp 0)'
        : `*${formatIDR(params.shippingFee)}*`;
    const modeDetail =
      params.pricingMode === 'zone_flat'
        ? params.zoneLabel
        : `Argo ${params.distanceKm.toFixed(1)} km`;
    lines.push(`Ongkir      : ${ongkirText} (${modeDetail})`);
  } else {
    lines.push(`Ongkir      : Rp 0 (Pick Up)`);
  }
  lines.push(`*TOTAL BAYAR: ${formatIDR(params.total)}*`);
  lines.push(`--------------------------------`);
  lines.push(
    `Mohon konfirmasi ketersediaan & info pembayaran ya Admin Chip Burger. Terima kasih!`,
  );

  const waText = lines.join('\n');
  const waUrl = `https://wa.me/${WA_TARGET_NUMBER}?text=${encodeURIComponent(waText)}`;
  return { waText, waUrl };
}
