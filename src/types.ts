export type MenuCategoryFilter = 'all' | 'bestseller' | 'double-cheese' | 'no-salad';

export type DeliveryMethod = 'delivery' | 'pickup';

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

export interface DeliveryConfig {
  originName: string;
  originLat: number;
  originLng: number;
  baseFare: number;
  baseDistanceKm: number;
  perKmRate: number;
}

export type DistanceSource = 'map_pin' | 'gps_haversine';

export interface DeliveryLocationState {
  address: string;
  addressDetail: string;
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
  timeSlot: string;
  address: string;
  addressDetail?: string;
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
