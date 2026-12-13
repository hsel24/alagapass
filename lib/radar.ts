import type { NearbyPetPlace } from '../types/database';

export type Point = { latitude: number; longitude: number };
export type SearchCenter = Point & { label: string };
export type DirectoryPlace = Omit<NearbyPetPlace, 'distance_m'>;
export type PlaceSnapshot = { savedAt: string; places: DirectoryPlace[] };

export const centers = [
  { label: 'Mandaluyong', latitude: 14.5783, longitude: 121.0326 },
  { label: 'Makati', latitude: 14.5547, longitude: 121.0244 },
  { label: 'Quezon City', latitude: 14.6517, longitude: 121.0493 },
  { label: 'Taguig', latitude: 14.5497, longitude: 121.0466 },
  { label: 'Pasig', latitude: 14.5609, longitude: 121.0765 },
] as const satisfies readonly SearchCenter[];

export const radii = [1, 5, 10, 25, 50] as const;
export const filters = ['All', '24/7 Emergency Vet', 'Regular Vet', 'Mall / Cafe', 'Accepts GCash'] as const;
export type Filter = typeof filters[number];

export function validPoint(point: Point) {
  return Number.isFinite(point.latitude) && Math.abs(point.latitude) <= 90 &&
    Number.isFinite(point.longitude) && Math.abs(point.longitude) <= 180;
}

function nullableText(value: unknown): string | null {
  if (value == null) return null;
  if (typeof value !== 'string') throw new Error('Invalid directory text');
  return value;
}

function fee(value: unknown): number | null {
  if (value == null) return null;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw new Error('Invalid fee');
  return value;
}

// Allowlist public directory fields. Never persist a search origin, query or measured distance.
export function directoryPlace(value: unknown): DirectoryPlace {
  if (!value || typeof value !== 'object') throw new Error('Invalid listing');
  const row = value as Record<string, unknown>;
  const { id, name, address, latitude, longitude, kind, emergency_service } = row;
  const spot_type = row.spot_type ?? null;
  const accepts_gcash = row.accepts_gcash ?? null;
  const verified_at = nullableText(row.verified_at);
  if (
    typeof id !== 'string' || !id || typeof name !== 'string' || !name.trim() ||
    typeof address !== 'string' || !address.trim() ||
    typeof latitude !== 'number' || typeof longitude !== 'number' || !validPoint({ latitude, longitude }) ||
    (kind !== 'vet' && kind !== 'pet_friendly') ||
    (emergency_service !== '24/7' && emergency_service !== 'after_hours' &&
      emergency_service !== 'on_call' && emergency_service !== 'none') ||
    (kind !== 'vet' && emergency_service !== 'none') ||
    (spot_type !== 'mall' && spot_type !== 'cafe' && spot_type !== 'other' && spot_type !== null) ||
    (accepts_gcash !== null && typeof accepts_gcash !== 'boolean') ||
    (verified_at !== null && !Number.isFinite(Date.parse(verified_at)))
  ) throw new Error('Invalid directory entry');
  return {
    id, name, address, latitude, longitude, kind, emergency_service, verified_at, spot_type, accepts_gcash,
    phone: nullableText(row.phone), consultation_fee_php: fee(row.consultation_fee_php),
    emergency_fee_php: fee(row.emergency_fee_php), fee_note: nullableText(row.fee_note),
    pet_rules: nullableText(row.pet_rules),
  };
}

// Offline estimates use the selected center, even after a change of location.
function distanceMeters(from: Point, to: Point) {
  const rad = Math.PI / 180;
  const a = Math.sin((to.latitude - from.latitude) * rad / 2) ** 2 +
    Math.cos(from.latitude * rad) * Math.cos(to.latitude * rad) *
    Math.sin((to.longitude - from.longitude) * rad / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(Math.min(1, a)));
}

export function nearbySaved(places: DirectoryPlace[], center: Point, radiusKm: number): NearbyPetPlace[] {
  return places.map(place => ({ ...place, distance_m: distanceMeters(center, place) }))
    .filter(place => place.distance_m <= radiusKm * 1000)
    .sort((a, b) => a.distance_m - b.distance_m);
}

export function filterPlaces(rows: NearbyPetPlace[], filter: Filter, search: string) {
  const words = search.toLowerCase().trim().split(/\s+/);
  return rows.filter(place => {
    const text = `${place.name} ${place.address}`.toLowerCase();
    if (!words.every(word => text.includes(word))) return false;
    switch (filter) {
      case 'All': return true;
      case '24/7 Emergency Vet': return place.kind === 'vet' && place.emergency_service === '24/7';
      case 'Regular Vet': return place.kind === 'vet' && place.emergency_service !== '24/7';
      case 'Mall / Cafe': return place.kind === 'pet_friendly' && (place.spot_type === 'mall' || place.spot_type === 'cafe');
      case 'Accepts GCash': return place.accepts_gcash === true;
    }
  });
}

export function distanceLabel(meters: number) {
  return (meters > 0 && meters < 100 ? '<0.1' : (meters / 1000).toFixed(1)) + ' km';
}
