export type MenuCategoryFilter = 'all' | 'bestseller' | 'double-cheese' | 'no-salad';

export type DeliveryMethod = 'delivery' | 'pickup';

export type DeliveryPricingMode = 'argo_map' | 'zone_flat';

export type OrderStatus = 'Menunggu' | 'Diproses' | 'Selesai';

export interface MenuItem {
  id: string;
  code: string;
  name: string;
  price: number;
  ingredients: string[];
  tags: string[];
  isBestSeller: boolean;
  stock: number;
}

export interface CartItem {
  menuId: string;
  name: string;
  price: number;
  qty: number;
  note?: string;
}

export interface DeliveryZone {
  id: string;
  label: string;
  areas: string;
  fee: number;
  minOrder: number;
  centerLat: number;
  centerLng: number;
}

export interface DeliveryConfig {
  originName: string;
  originLat: number;
  originLng: number;
  baseFare: number;
  baseDistanceKm: number;
  perKmRate: number;
  zones: DeliveryZone[];
}

export type DistanceSource = 'map_pin' | 'gps_haversine' | 'zone_flat';

export interface DeliveryLocationState {
  pricingMode: DeliveryPricingMode;
  zoneId: string;
  address: string;
  kecamatan: string;
  destLat: number | null;
  destLng: number | null;
  distanceKm: number;
  distanceSource: DistanceSource;
}

export interface CustomerCheckoutForm {
  name: string;
  phone: string;
  deliveryMethod: DeliveryMethod;
  timeSlot: string;
  notes: string;
  location: DeliveryLocationState;
}

export interface OrderRecord {
  id: string;
  queueNo: string;
  createdAt: string;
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
  items: Array<{
    menuId: string;
    name: string;
    qty: number;
    price: number;
    note?: string;
  }>;
  subtotal: number;
  shippingFee: number;
  total: number;
  status: OrderStatus;
  waText: string;
  waUrl: string;
}

export interface StoreSettings {
  isOpen: boolean;
  openNotice: string;
  hoursLabel: string;
}

export interface StoreSnapshot {
  menu: MenuItem[];
  storeSettings: StoreSettings;
  deliveryConfig: DeliveryConfig;
  updatedAt: number;
}

export interface StockSyncState {
  loading: boolean;
  source: 'server' | 'remote' | 'local';
  error: string | null;
  lastSyncedAt: string | null;
}
