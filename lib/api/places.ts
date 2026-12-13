import type { NearbyPetPlace } from '../../types/database';
import { centers, directoryPlace, validPoint, type Point } from '../radar';
import { getSupabase } from '../supabase';

// Fetch every category together so filtering works without another network request.
export async function fetchNearbyPlaces(
  center: Point = centers[0], radiusKm = 5, signal?: AbortSignal,
): Promise<NearbyPetPlace[]> {
  const p_radius_m = Math.round(radiusKm * 1000);
  if (!validPoint(center) || !Number.isFinite(radiusKm) || p_radius_m < 1 || p_radius_m > 50000) {
    throw new Error('Invalid search area');
  }
  const results: NearbyPetPlace[] = [];
  const pageSize = 250;
  for (;;) {
    const request = getSupabase().rpc('nearby_pet_places', {
      p_latitude: center.latitude, p_longitude: center.longitude, p_radius_m,
      p_kind: null, p_emergency_only: false,
    }).range(results.length, results.length + pageSize - 1);
    if (signal) request.abortSignal(signal);
    const { data, error } = await request;
    if (error) throw error;
    for (const row of data) {
      if (!Number.isFinite(row.distance_m) || row.distance_m < 0) throw new Error('Invalid distance');
      results.push({ ...directoryPlace(row), distance_m: row.distance_m });
    }
    if (data.length < pageSize) return results.sort((a, b) => a.distance_m - b.distance_m);
  }
}
