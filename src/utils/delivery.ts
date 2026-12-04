import type { DeliveryConfig, DeliveryLocationState, DeliveryZone } from '../types';

export const DEFAULT_DELIVERY_ZONES: DeliveryZone[] = [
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
    minOrder: 50000,
    centerLat: 5.5458,
    centerLng: 95.3315,
  },
  {
    id: 'zona-4',
    label: 'Zona 4 — Syiah Kuala, Ulee Kareng, Darussalam',
    areas: 'Syiah Kuala, Ulee Kareng, Darussalam',
    fee: 15000,
    minOrder: 50000,
    centerLat: 5.5685,
    centerLng: 95.3622,
  },
];

export const DEFAULT_DELIVERY_CONFIG: DeliveryConfig = {
  originName: 'Dapur Chip Burger — Jaya Baru, Banda Aceh',
  originLat: 5.5396,
  originLng: 95.3015,
  baseFare: 5000,
  baseDistanceKm: 2,
  perKmRate: 2500,
  zones: DEFAULT_DELIVERY_ZONES,
};

const EARTH_RADIUS_KM = 6371;
const ROAD_WINDING_FACTOR = 1.3;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function calculateHaversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

/**
 * Calculates real road distance estimate using Haversine formula × 1.3 urban road winding factor.
 */
export function estimateRoadDistanceKm(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number,
): number {
  const straight = calculateHaversineKm(originLat, originLng, destLat, destLng);
  const estimated = Math.max(0.2, straight * ROAD_WINDING_FACTOR);
  return Math.round(estimated * 10) / 10;
}

/**
 * Metered Argo fare from pin/GPS distance:
 * Base fare for 0..baseDistanceKm + perKmRate per additional km (rounded up).
 */
export function calculateArgoFare(distanceKm: number, config: DeliveryConfig): number {
  const safeDist =
    Number.isFinite(distanceKm) && !Number.isNaN(distanceKm) ? Math.max(0, distanceKm) : 0;
  const safeBaseFare =
    Number.isFinite(config.baseFare) && config.baseFare >= 0 ? config.baseFare : 5000;
  const safeBaseDist =
    Number.isFinite(config.baseDistanceKm) && config.baseDistanceKm >= 0
      ? config.baseDistanceKm
      : 2;
  const safePerKm =
    Number.isFinite(config.perKmRate) && config.perKmRate >= 0 ? config.perKmRate : 2500;

  if (safeDist <= safeBaseDist) {
    return Math.round(safeBaseFare);
  }

  const extraKm = Math.ceil(safeDist - safeBaseDist);
  return Math.round(safeBaseFare + extraKm * safePerKm);
}

export function findDeliveryZone(
  zones: DeliveryZone[],
  zoneId: string,
): DeliveryZone {
  return (
    zones.find((z) => z.id === zoneId) ??
    zones[0] ??
    DEFAULT_DELIVERY_ZONES[0]
  );
}

export function computeDeliveryQuote(
  location: DeliveryLocationState,
  config: DeliveryConfig,
): {
  shippingFee: number;
  minOrder: number;
  zone: DeliveryZone;
  label: string;
} {
  const zone = findDeliveryZone(config.zones, location.zoneId);

  if (location.pricingMode === 'zone_flat') {
    return {
      shippingFee: Math.max(0, Math.round(zone.fee)),
      minOrder: Math.max(0, Math.round(zone.minOrder)),
      zone,
      label: zone.label,
    };
  }

  const fee = calculateArgoFare(location.distanceKm, config);
  return {
    shippingFee: fee,
    minOrder: 0,
    zone,
    label: `Argo Peta/GPS (${location.distanceKm.toFixed(1)} km)`,
  };
}

/**
 * 100% free universal Google Maps point link (no API key or cloud billing).
 */
export function buildGoogleMapsPointUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

/**
 * 100% free universal Google Maps turn-by-turn directions URL for couriers (opens Google Maps app directly).
 */
export function buildGoogleMapsDirectionsUrl(destLat: number, destLng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${destLat.toFixed(6)},${destLng.toFixed(6)}`;
}
