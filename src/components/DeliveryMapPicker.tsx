import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  AlertCircle,
  Crosshair,
  ExternalLink,
  Loader2,
  Map as MapIcon,
  MapPin,
  Navigation,
} from 'lucide-react';
import type { DeliveryConfig, DeliveryLocationState } from '../types';
import {
  buildGoogleMapsDirectionsUrl,
  computeDeliveryQuote,
  estimateRoadDistanceKm,
  findDeliveryZone,
} from '../utils/delivery';
import { formatIDR } from '../data/menu';

interface DeliveryMapPickerProps {
  deliveryConfig: DeliveryConfig;
  location: DeliveryLocationState;
  subtotal: number;
  onChangeLocation: (next: DeliveryLocationState) => void;
}

function createPinIcon(fill: string, stroke: string, dot: string, label: string): L.DivIcon {
  return L.divIcon({
    className: 'chipburger-leaflet-pin',
    iconSize: [34, 44],
    iconAnchor: [17, 42],
    popupAnchor: [0, -38],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;filter:drop-shadow(0 3px 5px rgba(88,20,20,0.35));" title="${label}">
        <svg width="32" height="40" viewBox="0 0 32 40" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M16 1.5C8.544 1.5 2.5 7.544 2.5 15C2.5 24.75 16 38.5 16 38.5C16 38.5 29.5 24.75 29.5 15C29.5 7.544 23.456 1.5 16 1.5Z" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>
          <circle cx="16" cy="14.5" r="5.5" fill="${dot}"/>
        </svg>
      </div>
    `,
  });
}

export function DeliveryMapPicker({
  deliveryConfig,
  location,
  subtotal,
  onChangeLocation,
}: DeliveryMapPickerProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const originMarkerRef = useRef<L.Marker | null>(null);
  const destMarkerRef = useRef<L.Marker | null>(null);
  const lineRef = useRef<L.Polyline | null>(null);

  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsFeedback, setGpsFeedback] = useState<string | null>(null);

  const locationRef = useRef(location);
  locationRef.current = location;

  const configRef = useRef(deliveryConfig);
  configRef.current = deliveryConfig;

  const onChangeRef = useRef(onChangeLocation);
  onChangeRef.current = onChangeLocation;

  const selectedZone = findDeliveryZone(deliveryConfig.zones, location.zoneId);
  const activeLat = location.destLat ?? deliveryConfig.originLat + 0.006;
  const activeLng = location.destLng ?? deliveryConfig.originLng + 0.006;
  const quote = computeDeliveryQuote(location, deliveryConfig);

  const minOrderShortage =
    quote.minOrder > 0 && subtotal < quote.minOrder ? quote.minOrder - subtotal : 0;

  // Initialize free Leaflet + OpenStreetMap map (zero API key required)
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapInstanceRef.current) return;

    const originLat = configRef.current.originLat;
    const originLng = configRef.current.originLng;
    const initDestLat = locationRef.current.destLat ?? originLat + 0.006;
    const initDestLng = locationRef.current.destLng ?? originLng + 0.006;

    const map = L.map(container, {
      center: [initDestLat, initDestLng],
      zoom: 14,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const originIcon = createPinIcon('#7A1C1C', '#581414', '#F4B41A', 'Dapur Chip Burger');
    const customerIcon = createPinIcon('#D49A2A', '#581414', '#FFFFFF', 'Titik Antar Anda');

    const originMarker = L.marker([originLat, originLng], {
      icon: originIcon,
      draggable: false,
    })
      .addTo(map)
      .bindPopup(`<strong>${configRef.current.originName}</strong><br/>Titik Dapur`);

    const destMarker = L.marker([initDestLat, initDestLng], {
      icon: customerIcon,
      draggable: true,
    })
      .addTo(map)
      .bindPopup('<strong>Titik Antar Anda</strong><br/>Geser pin untuk akurasi lokasi');

    const routeLine = L.polyline(
      [
        [originLat, originLng],
        [initDestLat, initDestLng],
      ],
      {
        color: '#7A1C1C',
        weight: 3,
        dashArray: '6, 6',
        opacity: 0.85,
      },
    ).addTo(map);

    const commitPinPosition = (lat: number, lng: number, source: 'map_pin' | 'gps_haversine') => {
      const cfg = configRef.current;
      const distKm = estimateRoadDistanceKm(cfg.originLat, cfg.originLng, lat, lng);
      onChangeRef.current({
        ...locationRef.current,
        pricingMode: 'argo_map',
        destLat: lat,
        destLng: lng,
        distanceKm: distKm,
        distanceSource: source,
      });
    };

    destMarker.on('dragend', () => {
      const pos = destMarker.getLatLng();
      setGpsFeedback(null);
      commitPinPosition(pos.lat, pos.lng, 'map_pin');
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      destMarker.setLatLng(e.latlng);
      setGpsFeedback(null);
      commitPinPosition(e.latlng.lat, e.latlng.lng, 'map_pin');
    });

    mapInstanceRef.current = map;
    originMarkerRef.current = originMarker;
    destMarkerRef.current = destMarker;
    lineRef.current = routeLine;

    // Ensure crisp tile layout inside drawer animation
    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 180);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapInstanceRef.current = null;
      originMarkerRef.current = null;
      destMarkerRef.current = null;
      lineRef.current = null;
    };
  }, []);

  // Synchronize markers, dashed line, and origin when coordinates update
  useEffect(() => {
    const map = mapInstanceRef.current;
    const originMarker = originMarkerRef.current;
    const destMarker = destMarkerRef.current;
    const line = lineRef.current;
    if (!map || !originMarker || !destMarker || !line) return;

    originMarker.setLatLng([deliveryConfig.originLat, deliveryConfig.originLng]);
    destMarker.setLatLng([activeLat, activeLng]);
    line.setLatLngs([
      [deliveryConfig.originLat, deliveryConfig.originLng],
      [activeLat, activeLng],
    ]);
  }, [deliveryConfig.originLat, deliveryConfig.originLng, activeLat, activeLng]);

  const handleUseBrowserGps = () => {
    if (!navigator.geolocation) {
      setGpsFeedback(
        'Browser Anda tidak mendukung GPS. Silakan geser pin peta atau pilih Zona Kecamatan.',
      );
      return;
    }

    setGpsLoading(true);
    setGpsFeedback(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const distKm = estimateRoadDistanceKm(
          deliveryConfig.originLat,
          deliveryConfig.originLng,
          lat,
          lng,
        );

        const currAddr = locationRef.current.address.trim();
        onChangeLocation({
          ...locationRef.current,
          pricingMode: 'argo_map',
          address: currAddr || `Titik GPS (${lat.toFixed(5)}, ${lng.toFixed(5)})`,
          destLat: lat,
          destLng: lng,
          distanceKm: distKm,
          distanceSource: 'gps_haversine',
        });

        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo([lat, lng], 15, { duration: 0.7 });
        }

        setGpsFeedback('Lokasi GPS berhasil ditemukan! Geser pin jika ingin menyesuaikan titik.');
        setGpsLoading(false);
      },
      (err) => {
        setGpsLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsFeedback(
            'Izin GPS ditolak. Anda bisa menggeser pin di peta atau pilih tab Zona Kecamatan.',
          );
        } else {
          setGpsFeedback(
            'Sinyal GPS tidak terdeteksi. Geser pin di peta atau pilih tab Zona Kecamatan.',
          );
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const handleSelectZone = (zoneId: string) => {
    const zone = findDeliveryZone(deliveryConfig.zones, zoneId);
    const estKm = estimateRoadDistanceKm(
      deliveryConfig.originLat,
      deliveryConfig.originLng,
      zone.centerLat,
      zone.centerLng,
    );

    onChangeLocation({
      ...location,
      pricingMode: 'zone_flat',
      zoneId: zone.id,
      kecamatan: zone.areas,
      destLat: zone.centerLat,
      destLng: zone.centerLng,
      distanceKm: estKm,
      distanceSource: 'zone_flat',
    });

    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([zone.centerLat, zone.centerLng], 13, { duration: 0.6 });
    }
  };

  const freeCourierNavUrl = buildGoogleMapsDirectionsUrl(activeLat, activeLng);

  return (
    <div className="rounded-xl border border-[#581414]/15 bg-[#FAF6F0] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Navigation className="w-3.5 h-3.5 text-[#7A1C1C]" />
          <span className="text-xs font-extrabold text-[#581414]">
            Peta Lokasi &amp; Ongkir Banda Aceh
          </span>
        </div>
        <span className="text-[10px] font-semibold text-[#166534] bg-[#F0FDF4] border border-[#BBF7D0] px-2 py-0.5 rounded">
          OpenStreetMap Gratis
        </span>
      </div>

      {/* Pricing Mode Toggle: Argo Pin/GPS vs Zona Kecamatan */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#FFFFFF] border border-[#581414]/15">
        <button
          type="button"
          onClick={() =>
            onChangeLocation({
              ...location,
              pricingMode: 'argo_map',
              distanceSource:
                location.distanceSource === 'gps_haversine' ? 'gps_haversine' : 'map_pin',
            })
          }
          className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-[11px] font-extrabold transition-colors ${
            location.pricingMode === 'argo_map'
              ? 'bg-[#7A1C1C] text-[#FFFFFF]'
              : 'text-[#581414] hover:bg-[#FAF6F0]'
          }`}
        >
          <MapIcon className="w-3.5 h-3.5" />
          <span>Pin Peta / GPS (Argo)</span>
        </button>

        <button
          type="button"
          onClick={() =>
            onChangeLocation({
              ...location,
              pricingMode: 'zone_flat',
              distanceSource: 'zone_flat',
              kecamatan: selectedZone.areas,
            })
          }
          className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-[11px] font-extrabold transition-colors ${
            location.pricingMode === 'zone_flat'
              ? 'bg-[#7A1C1C] text-[#FFFFFF]'
              : 'text-[#581414] hover:bg-[#FAF6F0]'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          <span>Pilih Zona Kecamatan</span>
        </button>
      </div>

      {/* Interactive Leaflet + OpenStreetMap Canvas (Always mounted so switching modes is instant & bug-free) */}
      <div className="space-y-2">
        <div className="relative w-full h-[240px] rounded-xl overflow-hidden border border-[#581414]/20 bg-[#F3ECE1] z-0">
          <div ref={mapContainerRef} className="w-full h-full z-0" />
          <div className="pointer-events-none absolute bottom-2 left-2 z-[400] px-2.5 py-1 rounded bg-[#FFFFFF]/95 text-[10px] font-bold text-[#581414] border border-[#581414]/15 shadow-sm">
            Klik peta atau geser pin emas ke titik rumah Anda
          </div>
        </div>

        {/* GPS Button + Free Google Maps Navigation Link */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleUseBrowserGps}
            disabled={gpsLoading}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#7A1C1C] hover:bg-[#581414] text-[#FFFFFF] text-xs font-bold transition-colors disabled:opacity-60"
          >
            {gpsLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F4B41A]" />
            ) : (
              <Crosshair className="w-3.5 h-3.5 text-[#F4B41A]" />
            )}
            <span>📍 Gunakan Lokasi Saya Saat Ini (GPS)</span>
          </button>

          <a
            href={freeCourierNavUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#FFFFFF] hover:bg-[#F3ECE1] border border-[#581414]/20 text-[#581414] text-xs font-bold transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#7A1C1C]" />
            <span>Buka Rute Google Maps</span>
          </a>
        </div>

        {gpsFeedback && (
          <p className="text-[11px] font-semibold text-[#7A1C1C]">{gpsFeedback}</p>
        )}
      </div>

      {/* Quick Banda Aceh 4-Zone Selector (Always accessible as fallback or primary mode) */}
      <div>
        <label
          htmlFor="checkout-zone-select"
          className="block text-[11px] font-bold text-[#581414] mb-1"
        >
          {location.pricingMode === 'zone_flat'
            ? 'Pilih Zona Kecamatan Banda Aceh (Tarif Flat Zona) *'
            : 'Atau Pilih Cepat Zona Kecamatan (Jika GPS Tidak Aktif)'}
        </label>
        <select
          id="checkout-zone-select"
          value={location.zoneId}
          onChange={(e) => handleSelectZone(e.target.value)}
          className="w-full px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#581414]/20 text-xs font-semibold text-[#581414] focus:outline-none focus:border-[#7A1C1C]"
        >
          {deliveryConfig.zones.map((zone) => {
            const feeText = zone.fee === 0 ? 'GRATIS (Rp 0)' : formatIDR(zone.fee);
            const minText =
              zone.minOrder > 0 ? ` · Min. Order ${formatIDR(zone.minOrder)}` : '';
            return (
              <option key={zone.id} value={zone.id}>
                {zone.label} — {feeText}
                {minText}
              </option>
            );
          })}
        </select>
        <p className="text-[11px] text-[#581414]/70 mt-1 leading-relaxed">
          Cakupan: <span className="font-semibold text-[#581414]">{selectedZone.areas}</span>
        </p>
      </div>

      {/* Minimum Order Warning for Zone 3 / Zone 4 */}
      {minOrderShortage > 0 && (
        <div className="rounded-lg bg-[#FFFBEB] border border-[#F59E0B] px-3 py-2.5 text-xs text-[#92400E] flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" />
          <div>
            <p className="font-bold">
              Syarat Minimal Order {selectedZone.label}: {formatIDR(quote.minOrder)}
            </p>
            <p className="mt-0.5">
              Tambahkan pesanan{' '}
              <span className="font-extrabold">{formatIDR(minOrderShortage)}</span> lagi, atau
              gunakan mode <strong>Pin Peta / GPS (Argo)</strong>.
            </p>
          </div>
        </div>
      )}

      {/* Complete Street Address Input */}
      <div>
        <label
          htmlFor="checkout-address"
          className="block text-[11px] font-bold text-[#581414] mb-1"
        >
          Alamat Lengkap &amp; Patokan Rumah *
        </label>
        <textarea
          id="checkout-address"
          rows={2}
          required
          value={location.address}
          onChange={(e) => onChangeLocation({ ...location, address: e.target.value })}
          placeholder="Nama jalan, nomor rumah, warna pagar / patokan terdekat di Banda Aceh..."
          className="w-full px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#581414]/20 text-xs font-medium text-[#581414] placeholder:text-[#581414]/40 focus:outline-none focus:border-[#7A1C1C] resize-none"
        />
      </div>

      {/* Transparent Delivery Fee Summary */}
      <div className="rounded-lg bg-[#FFFFFF] border border-[#D49A2A]/45 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-extrabold text-[#581414] tabular-nums">
            {location.pricingMode === 'argo_map' ? (
              <>
                Jarak Tempuh ({location.distanceKm.toFixed(1)} km) • Ongkir{' '}
                <span className="text-[#D49A2A]">{formatIDR(quote.shippingFee)}</span>
              </>
            ) : (
              <>
                {selectedZone.label} • Ongkir{' '}
                <span className="text-[#D49A2A]">
                  {quote.shippingFee === 0 ? 'GRATIS (Rp 0)' : formatIDR(quote.shippingFee)}
                </span>
              </>
            )}
          </p>
          <p className="text-[10px] text-[#581414]/65 mt-0.5 tabular-nums">
            {location.pricingMode === 'argo_map'
              ? `Haversine × 1.3 · Argo: ${formatIDR(deliveryConfig.baseFare)} (0–${deliveryConfig.baseDistanceKm} km) + ${formatIDR(deliveryConfig.perKmRate)}/km`
              : quote.minOrder > 0
                ? `Tarif flat zona · Minimal order ${formatIDR(quote.minOrder)}`
                : 'Tarif flat zona · Tanpa syarat minimal order'}
          </p>
        </div>
        <span className="text-[10px] font-mono text-[#7A1C1C]">
          {activeLat.toFixed(4)}, {activeLng.toFixed(4)}
        </span>
      </div>
    </div>
  );
}
