import { EquipmentItem } from '../types/rental';

export interface GeoCoords {
  lat: number;
  lng: number;
}

export type GeolocationStatus = 'idle' | 'loading' | 'active' | 'error';

/**
 * Geographic coordinates (WGS84) for Serbian cities, Belgrade/Novi Sad/Niš
 * municipalities, and major urban centers so every listing resolves cleanly
 * to a real-world location for Haversine distance filtering.
 */
const LOCATION_COORDINATES: Record<string, GeoCoords> = {
  // Beograd & municipalities
  beograd: { lat: 44.8125, lng: 20.4612 },
  'beograd-stari grad': { lat: 44.8186, lng: 20.4601 },
  'beograd-vračar': { lat: 44.7982, lng: 20.4748 },
  'beograd-savski venac': { lat: 44.7964, lng: 20.4519 },
  'beograd-novi beograd': { lat: 44.8142, lng: 20.4152 },
  'beograd-zemun': { lat: 44.8431, lng: 20.4119 },
  'beograd-voždovac': { lat: 44.7736, lng: 20.4814 },
  'beograd-zvezdara': { lat: 44.8012, lng: 20.5112 },
  'beograd-palilula': { lat: 44.8261, lng: 20.4883 },
  'beograd-čukarica': { lat: 44.7704, lng: 20.4167 },
  'beograd-rakovica': { lat: 44.7453, lng: 20.4438 },
  'beograd-surčin': { lat: 44.7931, lng: 20.2804 },
  'beograd-grocka': { lat: 44.6716, lng: 20.7176 },
  'beograd-obrenovac': { lat: 44.6542, lng: 20.2002 },
  'beograd-lazarevac': { lat: 44.3834, lng: 20.2586 },
  'beograd-mladenovac': { lat: 44.4366, lng: 20.6939 },
  'beograd-barajevo': { lat: 44.5778, lng: 20.4178 },
  'beograd-sopot': { lat: 44.5204, lng: 20.5754 },

  // Novi Sad & municipalities
  'novi sad': { lat: 45.2671, lng: 19.8335 },
  'novi sad-novi sad': { lat: 45.2551, lng: 19.8452 },
  'novi sad-petrovaradin': { lat: 45.2496, lng: 19.8705 },

  // Niš & municipalities
  niš: { lat: 43.3209, lng: 21.8958 },
  'niš-medijana': { lat: 43.3196, lng: 21.9082 },
  'niš-palilula': { lat: 43.3114, lng: 21.8913 },
  'niš-pantelej': { lat: 43.3324, lng: 21.9114 },
  'niš-crveni krst': { lat: 43.3321, lng: 21.8832 },
  'niš-niška banja': { lat: 43.2932, lng: 22.0084 },

  // Major cities & municipalities across Serbia
  kragujevac: { lat: 44.0128, lng: 20.9114 },
  subotica: { lat: 46.1005, lng: 19.6651 },
  pančevo: { lat: 44.8708, lng: 20.6403 },
  zrenjanin: { lat: 45.3816, lng: 20.3892 },
  čačak: { lat: 43.8914, lng: 20.3497 },
  kraljevo: { lat: 43.7259, lng: 20.6896 },
  kruševac: { lat: 43.58, lng: 21.3339 },
  smederevo: { lat: 44.6644, lng: 20.9276 },
  leskovac: { lat: 42.9981, lng: 21.9461 },
  'užice-užice': { lat: 43.8556, lng: 19.8425 },
  'užice-sevojno': { lat: 43.8458, lng: 19.8981 },
  užice: { lat: 43.8556, lng: 19.8425 },
  valjevo: { lat: 44.2751, lng: 19.8982 },
  šabac: { lat: 44.7489, lng: 19.6908 },
  'vranje-vranje': { lat: 42.5514, lng: 21.9003 },
  'vranje-vranjska banja': { lat: 42.5553, lng: 21.9942 },
  vranje: { lat: 42.5514, lng: 21.9003 },
  sombor: { lat: 45.7742, lng: 19.1122 },
  'požarevac-požarevac': { lat: 44.6213, lng: 21.1878 },
  'požarevac-kostolac': { lat: 44.7161, lng: 21.1703 },
  požarevac: { lat: 44.6213, lng: 21.1878 },
  pirot: { lat: 43.1531, lng: 22.5861 },
  zaječar: { lat: 43.9036, lng: 22.2738 },
  kikinda: { lat: 45.8297, lng: 20.4653 },
  'sremska mitrovica': { lat: 44.9764, lng: 19.6122 },
  jagodina: { lat: 43.9771, lng: 21.2612 },
  vršac: { lat: 45.1167, lng: 21.3036 },
  bor: { lat: 44.0749, lng: 22.0959 },
  'novi pazar': { lat: 43.1367, lng: 20.5122 },
  loznica: { lat: 44.5333, lng: 19.2258 },
  prokuplje: { lat: 43.2342, lng: 21.5881 },
  inđija: { lat: 45.0482, lng: 20.0816 },
  'stara pazova': { lat: 44.985, lng: 20.1608 },
  ruma: { lat: 45.0081, lng: 19.8222 },
  aranđelovac: { lat: 44.3069, lng: 20.5561 },
  'gornji milanovac': { lat: 44.0238, lng: 20.4608 },
  paraćin: { lat: 43.8608, lng: 21.4078 },
  ćuprija: { lat: 43.9275, lng: 21.37 },
  'vrnjačka banja': { lat: 43.6225, lng: 20.8964 },
  'bačka palanka': { lat: 45.2508, lng: 19.3886 },
  vrbas: { lat: 45.5714, lng: 19.6408 },
  bečej: { lat: 45.6164, lng: 20.0333 },
  senta: { lat: 45.9275, lng: 20.0772 },
  apatin: { lat: 45.6711, lng: 18.9847 },
  temerin: { lat: 45.4086, lng: 19.8892 },
  'sremski karlovci': { lat: 45.2028, lng: 19.9344 },
  aleksinac: { lat: 43.5383, lng: 21.7047 },
  negotin: { lat: 44.2264, lng: 22.5308 },
  kladovo: { lat: 44.6067, lng: 22.6131 },
  knjaževac: { lat: 43.5664, lng: 22.2572 },
  sokobanja: { lat: 43.6439, lng: 21.8736 },
  'velika plana': { lat: 44.3342, lng: 21.0764 },
  'smederevska palanka': { lat: 44.3655, lng: 20.9589 },
  požega: { lat: 43.8461, lng: 20.035 },
  čak: { lat: 43.8914, lng: 20.3497 },
  čajetina: { lat: 43.7494, lng: 19.7131 },
  prijepolje: { lat: 43.3883, lng: 19.645 },
  'bajina bašta': { lat: 43.9708, lng: 19.5675 },
  trstenik: { lat: 43.6169, lng: 21.0022 },
  šid: { lat: 45.1283, lng: 19.2264 },
  kovin: { lat: 44.7475, lng: 20.9761 },
  topola: { lat: 44.2536, lng: 20.6844 },
};

/** Fine-grained neighborhood coordinates for seeded districts */
const DISTRICT_COORDINATES: Record<string, GeoCoords> = {
  'blok 30': { lat: 44.8152, lng: 20.4224 },
  fontana: { lat: 44.8235, lng: 20.4091 },
  dorćol: { lat: 44.8238, lng: 20.4648 },
  vračar: { lat: 44.7982, lng: 20.4748 },
  'zemunski kej': { lat: 44.8421, lng: 20.4184 },
  grbavica: { lat: 45.2458, lng: 19.8351 },
  'liman 3': { lat: 45.2398, lng: 19.8374 },
  medijana: { lat: 43.3196, lng: 21.9082 },
  'bulevar nemanjića': { lat: 43.3212, lng: 21.9165 },
  aerodrom: { lat: 44.0315, lng: 20.9032 },
};

const REFERENCE_CITIES: { name: string; coords: GeoCoords }[] = [
  { name: 'Beograd (Novi Beograd)', coords: LOCATION_COORDINATES['beograd-novi beograd'] },
  { name: 'Beograd (Centar)', coords: LOCATION_COORDINATES['beograd-stari grad'] },
  { name: 'Beograd (Vračar)', coords: LOCATION_COORDINATES['beograd-vračar'] },
  { name: 'Beograd (Zemun)', coords: LOCATION_COORDINATES['beograd-zemun'] },
  { name: 'Novi Sad', coords: LOCATION_COORDINATES['novi sad'] },
  { name: 'Niš', coords: LOCATION_COORDINATES['niš'] },
  { name: 'Kragujevac', coords: LOCATION_COORDINATES['kragujevac'] },
  { name: 'Subotica', coords: LOCATION_COORDINATES['subotica'] },
  { name: 'Pančevo', coords: LOCATION_COORDINATES['pančevo'] },
  { name: 'Čačak', coords: LOCATION_COORDINATES['čačak'] },
  { name: 'Kraljevo', coords: LOCATION_COORDINATES['kraljevo'] },
  { name: 'Kruševac', coords: LOCATION_COORDINATES['kruševac'] },
  { name: 'Zrenjanin', coords: LOCATION_COORDINATES['zrenjanin'] },
  { name: 'Leskovac', coords: LOCATION_COORDINATES['leskovac'] },
  { name: 'Užice', coords: LOCATION_COORDINATES['užice'] },
  { name: 'Smederevo', coords: LOCATION_COORDINATES['smederevo'] },
  { name: 'Valjevo', coords: LOCATION_COORDINATES['valjevo'] },
  { name: 'Šabac', coords: LOCATION_COORDINATES['šabac'] },
  { name: 'Vranje', coords: LOCATION_COORDINATES['vranje'] },
  { name: 'Sombor', coords: LOCATION_COORDINATES['sombor'] },
  { name: 'Novi Pazar', coords: LOCATION_COORDINATES['novi pazar'] },
];

function normalizeKey(value: string): string {
  return value.trim().toLowerCase();
}

function stripSerbianDiacritics(value: string): string {
  return value
    .toLowerCase()
    .replace(/č/g, 'c')
    .replace(/ć/g, 'c')
    .replace(/ž/g, 'z')
    .replace(/š/g, 's')
    .replace(/đ/g, 'dj');
}

const ASCII_LOCATION_MAP: Map<string, GeoCoords> = new Map(
  Object.entries(LOCATION_COORDINATES).map(([key, coords]) => [stripSerbianDiacritics(key), coords])
);

/**
 * Resolves geographic coordinates for a marketplace listing.
 * Uses explicit item coordinates if present, otherwise matches district or municipality/city.
 */
export function resolveItemCoordinates(
  item: Pick<EquipmentItem, 'city' | 'district' | 'coordinates'>
): GeoCoords {
  if (
    item.coordinates &&
    Number.isFinite(item.coordinates.lat) &&
    Number.isFinite(item.coordinates.lng)
  ) {
    return item.coordinates;
  }

  const districtKey = normalizeKey(item.district ?? '');
  if (districtKey && DISTRICT_COORDINATES[districtKey]) {
    return DISTRICT_COORDINATES[districtKey];
  }

  const cityKey = normalizeKey(item.city);
  if (LOCATION_COORDINATES[cityKey]) {
    return LOCATION_COORDINATES[cityKey];
  }

  const asciiCityKey = stripSerbianDiacritics(cityKey);
  const asciiExact = ASCII_LOCATION_MAP.get(asciiCityKey);
  if (asciiExact) {
    return asciiExact;
  }

  // Fallback to parent city before hyphen (e.g. "Beograd-Barajevo" -> "Beograd")
  const dashIdx = cityKey.indexOf('-');
  if (dashIdx !== -1) {
    const parentKey = cityKey.slice(0, dashIdx).trim();
    if (LOCATION_COORDINATES[parentKey]) {
      return LOCATION_COORDINATES[parentKey];
    }
    const asciiParent = ASCII_LOCATION_MAP.get(stripSerbianDiacritics(parentKey));
    if (asciiParent) {
      return asciiParent;
    }
  }

  // Default fallback: geographic center of Serbia (Kragujevac/Šumadija)
  return { lat: 44.0165, lng: 20.9114 };
}

/**
 * Computes great-circle distance in kilometers between two WGS84 coordinates (Haversine formula).
 */
export function calculateDistanceKm(from: GeoCoords, to: GeoCoords): number {
  const EARTH_RADIUS_KM = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);

  const sinHalfLat = Math.sin(dLat / 2);
  const sinHalfLng = Math.sin(dLng / 2);

  const a =
    sinHalfLat * sinHalfLat +
    Math.cos(lat1) * Math.cos(lat2) * sinHalfLng * sinHalfLng;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));

  return EARTH_RADIUS_KM * c;
}

export function formatDistanceKm(distanceKm: number): string {
  if (distanceKm < 1) {
    const meters = Math.max(100, Math.round((distanceKm * 1000) / 100) * 100);
    return meters >= 1000 ? '1,0 km' : `${meters} m`;
  }
  if (distanceKm < 10) {
    return `${distanceKm.toFixed(1).replace('.', ',')} km`;
  }
  return `${Math.round(distanceKm).toLocaleString('sr-RS')} km`;
}

export function findNearestReferenceCity(coords: GeoCoords): {
  name: string;
  distanceKm: number;
} {
  let nearest = REFERENCE_CITIES[0];
  let bestDist = calculateDistanceKm(coords, nearest.coords);

  for (let i = 1; i < REFERENCE_CITIES.length; i += 1) {
    const candidate = REFERENCE_CITIES[i];
    const dist = calculateDistanceKm(coords, candidate.coords);
    if (dist < bestDist) {
      bestDist = dist;
      nearest = candidate;
    }
  }

  return { name: nearest.name, distanceKm: bestDist };
}

export function formatGeolocationError(error: GeolocationPositionError): string {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return 'Pristup lokaciji je odbijen. Dozvolite pristup lokaciji u podešavanjima pregledača i pokušajte ponovo.';
    case error.POSITION_UNAVAILABLE:
      return 'Trenutnu lokaciju uređaja nije moguće odrediti. Proverite GPS ili mrežnu vezu.';
    case error.TIMEOUT:
      return 'Zahtev za određivanje lokacije je istekao. Pokušajte ponovo.';
    default:
      return 'Došlo je do greške pri očitavanju lokacije uređaja.';
  }
}

export function requestCurrentUserPosition(): Promise<GeoCoords> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      reject(new Error('Vaš pregledač ne podržava navigator.geolocation API.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (error) => {
        reject(new Error(formatGeolocationError(error)));
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000,
      }
    );
  });
}
