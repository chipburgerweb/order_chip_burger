import type { DeliveryConfig, DeliveryLocationState } from '../types';

export const DEFAULT_DELIVERY_CONFIG: DeliveryConfig = {
  originName: 'Dapur Chip Burger — Jaya Baru, Banda Aceh',
  originLat: 5.5396,
  originLng: 95.3015,
  baseFare: 5000,
  baseDistanceKm: 2,
  perKmRate: 2500,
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

export function computeDeliveryQuote(
  location: DeliveryLocationState,
  config: DeliveryConfig,
): {
  shippingFee: number;
  label: string;
} {
  const fee = calculateArgoFare(location.distanceKm, config);
  return {
    shippingFee: fee,
    label: `Ongkir Argo (${location.distanceKm.toFixed(1)} km)`,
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
