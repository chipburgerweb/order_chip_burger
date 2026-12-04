import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Loader2, MapPin, Navigation, Search, X } from 'lucide-react';
import type { DeliveryConfig, DeliveryLocationState } from '../types';
import {
  calculateHaversineKm,
  computeDeliveryQuote,
  estimateRoadDistanceKm,
} from '../utils/delivery';
import {
  extractSearchableLocationQuery,
  searchLocalBandaAcehPlaces,
  type AddressSuggestion,
} from '../data/bandaAcehPlaces';
import { formatIDR } from '../data/menu';

interface DeliveryMapPickerProps {
  deliveryConfig: DeliveryConfig;
  location: DeliveryLocationState;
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

function highlightKeywords(text: string, query: string): ReactNode {
  const words = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length >= 2)
    .slice(0, 5);
  if (words.length === 0) return text;

  const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'ig');
  const parts = text.split(regex);

  return parts.map((part, i) =>
    words.some((w) => part.toLowerCase() === w) ? (
      <mark key={i} className="bg-[#F4B41A]/35 text-[#581414] rounded-xs px-0.5 font-extrabold">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

/**
 * Free hybrid remote search:
 * 1) Calls local Express proxy (/api/geocode/search) combining Photon Komoot + Nominatim + cache
 * 2) Falls back directly to free Photon Komoot + Nominatim in browser for static hosting
 */
async function searchRemoteBandaAceh(
  rawQuery: string,
  signal?: AbortSignal,
): Promise<AddressSuggestion[]> {
  const cleaned = extractSearchableLocationQuery(rawQuery);
  if (cleaned.length < 2) return [];

  try {
    const res = await fetch(`/api/geocode/search?q=${encodeURIComponent(cleaned)}`, { signal });
    const ct = res.headers.get('content-type') ?? '';
    if (res.ok && ct.includes('application/json')) {
      const data = (await res.json()) as {
        results?: Array<{
          title?: string;
          subtitle?: string;
          category?: string;
          displayName?: string;
          lat?: number;
          lng?: number;
        }>;
      };
      if (Array.isArray(data.results)) {
        return data.results
          .filter(
            (r) =>
              typeof r.displayName === 'string' &&
              Number.isFinite(r.lat) &&
              Number.isFinite(r.lng),
          )
          .map((r) => ({
            title: (r.title || r.displayName!.split(',')[0] || '').trim(),
            subtitle: (r.subtitle || r.displayName!.split(',').slice(1).join(', ')).trim(),
            category: r.category || 'Lokasi',
            displayName: r.displayName!,
            lat: Number(r.lat),
            lng: Number(r.lng),
            source: 'osm' as const,
          }));
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return [];
    // Fall through to direct free Photon Komoot on static hosting
  }

  // Static-host direct free Photon Komoot fallback (no API key required)
  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(cleaned)}&lat=5.5483&lon=95.3238&limit=7&bbox=95.18,5.40,95.52,5.68`;
    const res = await fetch(url, { signal });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      features?: Array<{
        geometry?: { coordinates?: [number, number] };
        properties?: {
          name?: string;
          street?: string;
          housenumber?: string;
          district?: string;
          locality?: string;
          city?: string;
          postcode?: string;
        };
      }>;
    };
    const items: AddressSuggestion[] = [];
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

      const subtitle = Array.from(
        new Set(
          [
            p.name && streetFull && streetFull !== p.name ? streetFull : '',
            p.locality && p.locality !== title ? p.locality : '',
            p.district && p.district !== title ? p.district : '',
            p.city || 'Banda Aceh',
            p.postcode || '',
          ].filter(Boolean),
        ),
      ).join(', ');

      items.push({
        title,
        subtitle,
        category: p.street && !p.name ? 'Jalan' : 'Lokasi',
        displayName: subtitle ? `${title}, ${subtitle}` : title,
        lat,
        lng,
        source: 'osm',
      });
    }
    return items;
  } catch {
    return [];
  }
}

async function reverseGeocodeAddress(lat: number, lng: number): Promise<string | null> {
  try {
    const res = await fetch(
      `/api/geocode/reverse?lat=${lat.toFixed(6)}&lng=${lng.toFixed(6)}`,
    );
    const ct = res.headers.get('content-type') ?? '';
    if (res.ok && ct.includes('application/json')) {
      const data = (await res.json()) as { address?: string | null };
      if (data.address) return data.address;
    }
  } catch {
    // Fall through to direct OSM Nominatim on static hosting
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat.toFixed(6)}&lon=${lng.toFixed(6)}&format=jsonv2&addressdetails=1&zoom=18&accept-language=id`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = (await res.json()) as { display_name?: string };
    return data.display_name?.trim() || null;
  } catch {
    return null;
  }
}

function mergeSuggestions(
  local: AddressSuggestion[],
  remote: AddressSuggestion[],
): AddressSuggestion[] {
  const merged: AddressSuggestion[] = [...local];
  for (const item of remote) {
    const isDup = merged.some(
      (existing) =>
        existing.title.toLowerCase() === item.title.toLowerCase() ||
        calculateHaversineKm(existing.lat, existing.lng, item.lat, item.lng) < 0.08,
    );
    if (!isDup) {
      merged.push(item);
    }
  }
  return merged.slice(0, 8);
}

export function DeliveryMapPicker({
  deliveryConfig,
  location,
  onChangeLocation,
}: DeliveryMapPickerProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const originMarkerRef = useRef<L.Marker | null>(null);
  const destMarkerRef = useRef<L.Marker | null>(null);
  const lineRef = useRef<L.Polyline | null>(null);

  const [gpsLoading, setGpsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    tone: 'ok' | 'warn';
    text: string;
  } | null>(null);

  const [searchingRemote, setSearchingRemote] = useState(false);
  const [remoteSuggestions, setRemoteSuggestions] = useState<AddressSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const suppressAutoSearchRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  const locationRef = useRef(location);
  locationRef.current = location;

  const configRef = useRef(deliveryConfig);
  configRef.current = deliveryConfig;

  const onChangeRef = useRef(onChangeLocation);
  onChangeRef.current = onChangeLocation;

  const activeLat = location.destLat ?? deliveryConfig.originLat + 0.006;
  const activeLng = location.destLng ?? deliveryConfig.originLng + 0.006;
  const quote = computeDeliveryQuote(location, deliveryConfig);

  // Layer 1: Instant 0ms local Banda Aceh suggestions on 2+ chars
  const localSuggestions = useMemo(() => {
    const q = location.address.trim();
    if (!showSuggestions || q.length < 2 || q.startsWith('Titik GPS (')) return [];
    return searchLocalBandaAcehPlaces(q, 5);
  }, [location.address, showSuggestions]);

  // Combined deduplicated suggestions (instant local + live Photon/Nominatim)
  const suggestions = useMemo(
    () => mergeSuggestions(localSuggestions, remoteSuggestions),
    [localSuggestions, remoteSuggestions],
  );

  // Close dropdown on click outside
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Layer 2: Fast 220ms debounced + abortable Photon & Nominatim live search
  useEffect(() => {
    const q = location.address.trim();
    if (suppressAutoSearchRef.current) {
      suppressAutoSearchRef.current = false;
      return;
    }
    if (!showSuggestions || q.length < 2 || q.startsWith('Titik GPS (')) {
      abortRef.current?.abort();
      setRemoteSuggestions([]);
      setSearchingRemote(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setSearchingRemote(true);
      const found = await searchRemoteBandaAceh(q, controller.signal);
      if (!controller.signal.aborted) {
        setRemoteSuggestions(found);
        setSearchingRemote(false);
      }
    }, 220);

    return () => {
      window.clearTimeout(timer);
    };
  }, [location.address, showSuggestions]);

  // Initialize free Leaflet + OpenStreetMap map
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
      attribution: '&copy; OpenStreetMap',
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
        destLat: lat,
        destLng: lng,
        distanceKm: distKm,
        distanceSource: source,
      });

      const currAddr = locationRef.current.address.trim();
      if (!currAddr || currAddr.startsWith('Titik GPS (')) {
        void reverseGeocodeAddress(lat, lng).then((resolved) => {
          if (resolved) {
            suppressAutoSearchRef.current = true;
            onChangeRef.current({
              ...locationRef.current,
              address: resolved,
            });
          }
        });
      }
    };

    destMarker.on('dragend', () => {
      const pos = destMarker.getLatLng();
      setStatusMessage(null);
      commitPinPosition(pos.lat, pos.lng, 'map_pin');
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      destMarker.setLatLng(e.latlng);
      setStatusMessage(null);
      commitPinPosition(e.latlng.lat, e.latlng.lng, 'map_pin');
    });

    mapInstanceRef.current = map;
    originMarkerRef.current = originMarker;
    destMarkerRef.current = destMarker;
    lineRef.current = routeLine;

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 180);

    return () => {
      window.clearTimeout(resizeTimer);
      abortRef.current?.abort();
      map.remove();
      mapInstanceRef.current = null;
      originMarkerRef.current = null;
      destMarkerRef.current = null;
      lineRef.current = null;
    };
  }, []);

  // Synchronize markers & dashed line when coordinates update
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

  const applySelectedSuggestion = (item: AddressSuggestion) => {
    const distKm = estimateRoadDistanceKm(
      deliveryConfig.originLat,
      deliveryConfig.originLng,
      item.lat,
      item.lng,
    );
    suppressAutoSearchRef.current = true;
    abortRef.current?.abort();
    setShowSuggestions(false);
    setRemoteSuggestions([]);
    setActiveIndex(-1);
    setStatusMessage({
      tone: 'ok',
      text: `Pin dikunci di ${item.title} (${distKm.toFixed(1)} km). Anda bisa tambahkan nomor rumah atau patokan di kolom alamat.`,
    });

    onChangeLocation({
      ...location,
      address: item.displayName,
      destLat: item.lat,
      destLng: item.lng,
      distanceKm: distKm,
      distanceSource: 'map_pin',
    });

    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([item.lat, item.lng], 16, { duration: 0.55 });
    }
  };

  const handleManualFindOnMap = async () => {
    const q = location.address.trim();
    if (q.length < 2) {
      setStatusMessage({
        tone: 'warn',
        text: 'Ketik minimal 2 huruf nama jalan, gampong, atau patokan di Banda Aceh.',
      });
      return;
    }

    const instantLocal = searchLocalBandaAcehPlaces(q, 5);
    setSearchingRemote(true);
    setStatusMessage(null);
    const remote = await searchRemoteBandaAceh(q);
    setSearchingRemote(false);

    const combined = mergeSuggestions(instantLocal, remote);
    if (combined.length === 0) {
      setRemoteSuggestions([]);
      setShowSuggestions(false);
      setStatusMessage({
        tone: 'warn',
        text: 'Alamat persis belum ditemukan — coba ketik nama jalan/gampong utamanya lalu geser pin emas di peta.',
      });
      return;
    }

    if (combined.length === 1) {
      applySelectedSuggestion(combined[0]);
      return;
    }

    setRemoteSuggestions(remote);
    setShowSuggestions(true);
    setActiveIndex(0);

    const top = combined[0];
    const distKm = estimateRoadDistanceKm(
      deliveryConfig.originLat,
      deliveryConfig.originLng,
      top.lat,
      top.lng,
    );
    onChangeLocation({
      ...location,
      destLat: top.lat,
      destLng: top.lng,
      distanceKm: distKm,
      distanceSource: 'map_pin',
    });
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([top.lat, top.lng], 16, { duration: 0.55 });
    }
    setStatusMessage({
      tone: 'ok',
      text: `Pin diarahkan ke ${top.title}. Pilih alamat paling sesuai di daftar atau geser pin emas.`,
    });
  };

  const handleAddressKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' && showSuggestions && suggestions.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp' && showSuggestions && suggestions.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter') {
      if (showSuggestions && activeIndex >= 0 && suggestions[activeIndex]) {
        e.preventDefault();
        applySelectedSuggestion(suggestions[activeIndex]);
      } else if (showSuggestions && suggestions.length > 0) {
        e.preventDefault();
        applySelectedSuggestion(suggestions[0]);
      } else {
        e.preventDefault();
        void handleManualFindOnMap();
      }
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
      setActiveIndex(-1);
    }
  };

  const handleUseBrowserGps = () => {
    if (!navigator.geolocation) {
      setStatusMessage({
        tone: 'warn',
        text: 'GPS tidak tersedia di browser ini. Ketik alamat di atas atau geser pin peta.',
      });
      return;
    }

    setGpsLoading(true);
    setStatusMessage(null);
    setShowSuggestions(false);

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
        suppressAutoSearchRef.current = true;
        onChangeLocation({
          ...locationRef.current,
          address: currAddr || `Titik GPS (${lat.toFixed(5)}, ${lng.toFixed(5)})`,
          destLat: lat,
          destLng: lng,
          distanceKm: distKm,
          distanceSource: 'gps_haversine',
        });

        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo([lat, lng], 16, { duration: 0.65 });
        }

        void reverseGeocodeAddress(lat, lng).then((resolved) => {
          if (resolved && (!currAddr || currAddr.startsWith('Titik GPS ('))) {
            suppressAutoSearchRef.current = true;
            onChangeRef.current({
              ...locationRef.current,
              address: resolved,
            });
          }
        });

        setStatusMessage({
          tone: 'ok',
          text: 'Lokasi GPS ditemukan & alamat terisi otomatis.',
        });
        setGpsLoading(false);
      },
      (err) => {
        setGpsLoading(false);
        setStatusMessage({
          tone: 'warn',
          text:
            err.code === err.PERMISSION_DENIED
              ? 'Izin GPS ditolak. Ketik nama jalan di kolom alamat atau geser pin di peta.'
              : 'Sinyal GPS tidak terdeteksi. Ketik nama jalan atau geser pin di peta.',
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  return (
    <div className="rounded-xl border border-[#581414]/15 bg-[#FAF6F0] p-3.5 space-y-3">
      {/* Section Heading */}
      <div className="flex items-center gap-1.5">
        <Navigation className="w-3.5 h-3.5 text-[#7A1C1C]" />
        <span className="text-xs font-extrabold text-[#581414]">
          Alamat &amp; Titik Antar
        </span>
      </div>

      {/* Fast Detailed Address Search (0ms Local Index + Parallel Photon & Nominatim) */}
      <div ref={wrapperRef} className="relative space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="checkout-address"
            className="block text-[11px] font-bold text-[#581414]"
          >
            Cari Lokasi / Jalan di Peta *
          </label>
          <button
            type="button"
            onClick={() => void handleManualFindOnMap()}
            disabled={searchingRemote}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#FFFFFF] hover:bg-[#7A1C1C] hover:text-[#FFFFFF] border border-[#7A1C1C]/30 text-[11px] font-bold text-[#7A1C1C] transition-colors disabled:opacity-60"
          >
            {searchingRemote ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Search className="w-3 h-3" />
            )}
            <span>Deteksi di Peta</span>
          </button>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#581414]/45 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="checkout-address"
            type="text"
            required
            autoComplete="off"
            value={location.address}
            onFocus={() => {
              if (location.address.trim().length >= 2) setShowSuggestions(true);
            }}
            onKeyDown={handleAddressKeyDown}
            onChange={(e) => {
              setShowSuggestions(true);
              setActiveIndex(-1);
              setStatusMessage(null);
              onChangeLocation({ ...location, address: e.target.value });
            }}
            placeholder="Ketik jalan, gampong, kampus, atau area (cth: Jl Teuku Umar, Lamjamee, USK)..."
            className="w-full pl-8 pr-8 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#581414]/20 text-xs font-medium text-[#581414] placeholder:text-[#581414]/40 focus:outline-none focus:border-[#7A1C1C]"
          />

          {location.address.length > 0 && (
            <button
              type="button"
              onClick={() => {
                abortRef.current?.abort();
                setRemoteSuggestions([]);
                setShowSuggestions(false);
                setActiveIndex(-1);
                setStatusMessage(null);
                onChangeLocation({ ...location, address: '' });
              }}
              className="absolute top-1/2 -translate-y-1/2 right-2 w-5 h-5 rounded-full bg-[#FAF6F0] hover:bg-[#581414]/15 flex items-center justify-center text-[#581414]/65 transition-colors"
              aria-label="Hapus lokasi"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Rich Detailed Suggestions Dropdown */}
        {showSuggestions && (suggestions.length > 0 || searchingRemote) && (
          <div className="relative z-[500] rounded-xl bg-[#FFFFFF] border border-[#581414]/20 shadow-lg overflow-hidden">
            {suggestions.length > 0 && (
              <ul className="max-h-56 overflow-y-auto divide-y divide-[#581414]/10">
                {suggestions.map((sug, idx) => {
                  const estKm = estimateRoadDistanceKm(
                    deliveryConfig.originLat,
                    deliveryConfig.originLng,
                    sug.lat,
                    sug.lng,
                  );
                  const isActive = idx === activeIndex;

                  return (
                    <li key={`${sug.lat}-${sug.lng}-${idx}`}>
                      <button
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => applySelectedSuggestion(sug)}
                        className={`w-full px-3 py-2.5 text-left transition-colors flex items-start justify-between gap-2.5 ${
                          isActive ? 'bg-[#FAF6F0]' : 'hover:bg-[#FAF6F0]'
                        }`}
                      >
                        <div className="flex items-start gap-2 min-w-0">
                          <MapPin className="w-3.5 h-3.5 text-[#7A1C1C] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-bold text-[#581414] leading-snug">
                                {highlightKeywords(sug.title, location.address)}
                              </span>
                              <span className="text-[10px] font-semibold text-[#7A1C1C] bg-[#FAF6F0] border border-[#581414]/12 px-1.5 py-0.2 rounded">
                                {sug.category}
                              </span>
                            </div>
                            {sug.subtitle && (
                              <p className="text-[11px] text-[#581414]/65 leading-snug mt-0.5 line-clamp-2">
                                {highlightKeywords(sug.subtitle, location.address)}
                              </p>
                            )}
                          </div>
                        </div>

                        <span className="text-[11px] font-extrabold text-[#D49A2A] tabular-nums shrink-0 mt-0.5">
                          {estKm.toFixed(1)} km
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {searchingRemote && (
              <div className="px-3 py-2 bg-[#FAF6F0]/75 border-t border-[#581414]/10 flex items-center gap-1.5 text-[11px] font-medium text-[#581414]/70">
                <Loader2 className="w-3 h-3 animate-spin text-[#7A1C1C]" />
                <span>Mencari detail jalan &amp; lokasi di Banda Aceh...</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Dedicated Address Detail (House No, Lorong, Landmark) — never overwritten by GPS/Pin */}
      <div>
        <label
          htmlFor="checkout-address-detail"
          className="block text-[11px] font-bold text-[#581414] mb-1"
        >
          Detail Alamat (No. Rumah, Lorong, Patokan)
        </label>
        <input
          id="checkout-address-detail"
          type="text"
          maxLength={180}
          value={location.addressDetail}
          onChange={(e) =>
            onChangeLocation({ ...location, addressDetail: e.target.value })
          }
          placeholder="Contoh: Lr. Melati No. 12, pagar hitam samping masjid / kos lantai 2"
          className="w-full px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#581414]/20 text-xs font-medium text-[#581414] placeholder:text-[#581414]/40 focus:outline-none focus:border-[#7A1C1C]"
        />
      </div>

      {/* Interactive Map + Single Full-Width GPS Action */}
      <div className="space-y-2">
        <div className="relative isolate w-full h-[215px] rounded-xl overflow-hidden border border-[#581414]/20 bg-[#F3ECE1] z-0">
          <div ref={mapContainerRef} className="w-full h-full z-0" />
          <div className="pointer-events-none absolute bottom-2 left-2 z-[400] px-2.5 py-1 rounded bg-[#FFFFFF]/95 text-[10px] font-bold text-[#581414] border border-[#581414]/15 shadow-sm">
            Ketuk peta atau geser pin emas ke titik rumah Anda
          </div>
        </div>

        <button
          type="button"
          onClick={handleUseBrowserGps}
          disabled={gpsLoading}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#7A1C1C] hover:bg-[#581414] text-[#FFFFFF] text-xs font-bold transition-colors disabled:opacity-60"
        >
          {gpsLoading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F4B41A]" />
          ) : (
            <Crosshair className="w-3.5 h-3.5 text-[#F4B41A]" />
          )}
          <span>Gunakan Lokasi Saya Saat Ini (GPS)</span>
        </button>

        {statusMessage && (
          <p
            className={`text-[11px] font-semibold ${
              statusMessage.tone === 'ok' ? 'text-[#166534]' : 'text-[#7A1C1C]'
            }`}
          >
            {statusMessage.text}
          </p>
        )}
      </div>

      {/* Clean Argo Distance & Shipping Fee Summary */}
      <div className="rounded-lg bg-[#FFFFFF] border border-[#D49A2A]/45 px-3.5 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-extrabold text-[#581414] tabular-nums">
            Estimasi Jarak {location.distanceKm.toFixed(1)} km
          </p>
          <p className="text-[10px] text-[#581414]/65 mt-0.5 tabular-nums">
            Tarif {formatIDR(deliveryConfig.baseFare)} (0–{deliveryConfig.baseDistanceKm} km) +{' '}
            {formatIDR(deliveryConfig.perKmRate)}/km
          </p>
        </div>
        <span className="text-sm font-black text-[#D49A2A] tabular-nums shrink-0">
          {quote.shippingFee === 0 ? 'GRATIS' : formatIDR(quote.shippingFee)}
        </span>
      </div>
    </div>
  );
}
