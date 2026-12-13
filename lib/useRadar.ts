import * as Location from 'expo-location';
import { useEffect, useMemo, useRef, useState } from 'react';

import type { NearbyPetPlace } from '../types/database';
import { fetchNearbyPlaces } from './api/places';
import type { PetCache } from './cache';
import { centers, nearbySaved, validPoint, type SearchCenter } from './radar';

type LocationResult = { center: SearchCenter; notice: string };

export async function detectCenter(): Promise<LocationResult> {
  const fallback = centers[0];
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) {
      return { center: fallback, notice: 'Location permission denied.' };
    }
    if (!await Location.hasServicesEnabledAsync()) {
      return { center: fallback, notice: 'Location services are off.' };
    }
    const { coords } = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => reject(new Error('Location timed out')), 10000);
      }),
    ]);
    if (!validPoint(coords)) throw new Error('Invalid location');
    return {
      center: { label: 'My location', latitude: coords.latitude, longitude: coords.longitude },
      notice: '',
    };
  } catch {
    return { center: fallback, notice: 'Location unavailable.' };
  } finally {
    clearTimeout(timeout);
  }
}

export function useSearchCenter() {
  const [center, setCenter] = useState<SearchCenter>(centers[0]);
  const [locating, setLocating] = useState(false);
  const [notice, setNotice] = useState('');
  const request = useRef(0);

  function choose(next: SearchCenter) {
    request.current++;
    setLocating(false);
    setNotice('');
    setCenter(next);
  }

  async function locate() {
    const current = ++request.current;
    setLocating(true);
    setNotice('');
    const result = await detectCenter();
    if (request.current !== current) return;
    setCenter(result.center);
    setNotice(result.notice);
    setLocating(false);
  }

  return { center, choose, locate, notice, locating };
}

type Result = {
  rows: NearbyPetPlace[];
  savedAt: string | null;
  status: 'loading' | 'ready' | 'offline' | 'failed';
  cacheError?: boolean;
};

export function useRadar(cache: PetCache, center: SearchCenter, radius: number, offline: boolean) {
  const [revision, bump] = useState(0);
  const query = useMemo(() => ({ cache, center, radius, offline, revision }),
    [cache, center, radius, offline, revision]);
  const [result, setResult] = useState<Result & { query: typeof query }>();

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let timeout: ReturnType<typeof setTimeout> | undefined;

    async function load() {
      const saved = await cache.readPlaces();
      if (signal.aborted) return;
      const fallback = {
        query, savedAt: saved?.savedAt ?? null,
        rows: nearbySaved(saved?.places ?? [], center, radius),
      };
      setResult({ ...fallback, status: offline ? 'offline' : 'loading' });
      if (offline) return;

      // A connected network can still be unreachable. Keep saved contacts usable.
      timeout = setTimeout(() => {
        controller.abort();
        setResult({ ...fallback, status: 'failed' });
      }, 15000);
      try {
        const rows = await fetchNearbyPlaces(center, radius, signal);
        clearTimeout(timeout);
        if (signal.aborted) return;
        const savedAt = new Date().toISOString();
        const live = { query, rows, savedAt, status: 'ready' as const };
        setResult(live);
        try {
          await cache.writePlaces({ savedAt, places: rows });
        } catch {
          if (!signal.aborted) setResult({ ...live, cacheError: true });
        }
      } catch {
        clearTimeout(timeout);
        if (!signal.aborted) setResult({ ...fallback, status: 'failed' });
      }
    }
    void load();
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [query, cache, center, radius, offline]);

  // Never render the previous search's distances or account while a new read starts.
  const current: Result = result?.query === query ? result : { rows: [], savedAt: null, status: 'loading' };
  return { ...current, refresh: () => bump(value => value + 1) };
}
