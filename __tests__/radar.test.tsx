import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react-native';

import RadarScreen from '../app/(tabs)/radar';
import { fetchNearbyPlaces } from '../lib/api/places';
import { PetCache } from '../lib/cache';
import { centers, filterPlaces, nearbySaved, type SearchCenter } from '../lib/radar';
import { detectCenter, useRadar, useSearchCenter } from '../lib/useRadar';
import type { NearbyPetPlace } from '../types/database';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../lib/recordMedia', () => ({ clearMedia: jest.fn() }));
const mockPermission = jest.fn();
const mockServices = jest.fn();
const mockPosition = jest.fn();
jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  requestForegroundPermissionsAsync: () => mockPermission(),
  hasServicesEnabledAsync: () => mockServices(),
  getCurrentPositionAsync: () => mockPosition(),
}));
let mockCache: PetCache;
jest.mock('../lib/auth', () => ({ useAuth: () => ({ account: mockCache }) }));
jest.mock('../lib/pets', () => ({ usePets: () => ({ offline: false }) }));
const mockRpc = jest.fn();
const mockResponse = jest.fn();
jest.mock('../lib/supabase', () => ({ getSupabase: () => ({ rpc: mockRpc }) }));

const vet: NearbyPetPlace = {
  id: 'vet', name: 'Test Animal Hospital', kind: 'vet', address: 'Maysilo Circle',
  latitude: 14.57801, longitude: 121.03291, phone: '+63280000000', distance_m: 45,
  emergency_service: '24/7', verified_at: null, accepts_gcash: true, consultation_fee_php: 600,
  emergency_fee_php: null, fee_note: null, pet_rules: null, spot_type: null,
};
const clinic: NearbyPetPlace = {
  ...vet, id: 'clinic', name: 'Day Clinic', emergency_service: 'on_call',
  accepts_gcash: null, distance_m: 600, latitude: 14.583,
};
const mall: NearbyPetPlace = {
  ...vet, id: 'mall', name: 'Dog Mall', kind: 'pet_friendly', emergency_service: 'none',
  spot_type: 'mall', pet_rules: 'Bring a carrier', phone: null, consultation_fee_php: null,
  accepts_gcash: false, latitude: 14.59, distance_m: 1400,
};
const response = { data: [mall, clinic, vet], error: null };

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  mockCache = new PetCache('owner');
  mockResponse.mockResolvedValue(response);
  mockRpc.mockImplementation(() => ({
    range: () => Object.assign(mockResponse(), { abortSignal: jest.fn() }),
  }));
  mockPermission.mockResolvedValue({ granted: true });
  mockServices.mockResolvedValue(true);
});

it('queries PostGIS in meters from the default center, then filters without more RPC calls', async () => {
  const rows = await fetchNearbyPlaces();
  expect(mockRpc).toHaveBeenCalledWith('nearby_pet_places', {
    p_latitude: centers[0].latitude, p_longitude: centers[0].longitude, p_radius_m: 5000,
    p_kind: null, p_emergency_only: false,
  });
  expect(rows).toEqual([vet, clinic, mall]);
  const afterHours = { ...clinic, emergency_service: 'after_hours' as const };
  expect(filterPlaces([...rows, afterHours], '24/7 Emergency Vet', '')).toEqual([vet]);
  expect(filterPlaces([...rows, afterHours], 'Regular Vet', '')).toEqual([clinic, afterHours]);
  expect(filterPlaces(rows, 'Mall / Cafe', '  dog ')).toEqual([mall]);
  expect(filterPlaces(rows, 'Accepts GCash', 'maysilo')).toEqual([vet]);
  expect(filterPlaces(rows, 'All', 'Missing')).toEqual([]);
  await expect(fetchNearbyPlaces(centers[0], 51)).rejects.toThrow();
  await expect(fetchNearbyPlaces({ latitude: 120, longitude: 14 })).rejects.toThrow();
  expect(mockRpc).toHaveBeenCalledTimes(1);
});

it('stores only public listings, recalculates offline distances, and clears them on sign-out', async () => {
  const place = { ...vet, origin: 'private-origin', distance_m: 4876.34 };
  const snapshot = { savedAt: new Date().toISOString(), places: [place, mall] };
  await mockCache.writePlaces(snapshot);
  const raw = JSON.stringify(await AsyncStorage.multiGet(await AsyncStorage.getAllKeys()));
  expect(raw).not.toMatch(/private-origin|distance_m|4876.34/);
  expect(await new PetCache('other').readPlaces()).toBeNull();
  const cached = await new PetCache('owner').readPlaces();
  expect(nearbySaved(cached!.places, vet, 1)).toEqual([{ ...vet, distance_m: 0 }]);
  expect(nearbySaved(cached!.places, mall, 1)).toEqual([{ ...mall, distance_m: 0 }]);
  await mockCache.clear();
  await mockCache.writePlaces(snapshot);
  expect(await new PetCache('owner').readPlaces()).toBeNull();
});

it('keeps the last snapshot on failure and skips network requests offline', async () => {
  const savedAt = '2026-01-30T00:00:00Z';
  await mockCache.writePlaces({ savedAt, places: [vet] });
  mockResponse.mockResolvedValueOnce({ error: new Error('network'), data: null });
  const { result, rerender } = renderHook((offline: boolean) =>
    useRadar(mockCache, centers[0], 5, offline), { initialProps: true });
  await waitFor(() => expect(result.current.status).toBe('offline'));
  expect(mockRpc).not.toHaveBeenCalled();
  rerender(false);
  await waitFor(() => expect(result.current.status).toBe('failed'));
  expect(result.current.rows[0]?.name).toBe(vet.name);
  expect((await mockCache.readPlaces())?.savedAt).toBe(savedAt);
  act(() => result.current.refresh());
  await waitFor(() => expect(result.current.status).toBe('ready'));
  expect(result.current.rows).toHaveLength(3);
});

it('rejects corrupt data and ignores a late response from a previous area', async () => {
  await mockCache.writePlaces({ places: [vet], savedAt: new Date().toISOString() });
  const [key] = await AsyncStorage.getAllKeys();
  await AsyncStorage.setItem(key!, '{');
  expect(await mockCache.readPlaces()).toBeNull();
  let resolve!: (value: typeof response) => void;
  mockResponse.mockReturnValueOnce(new Promise(done => { resolve = done; }))
    .mockResolvedValueOnce({ data: [mall], error: null });
  const { result, rerender } = renderHook((center: SearchCenter) =>
    useRadar(mockCache, center, 5, false), { initialProps: centers[0] as SearchCenter });
  await waitFor(() => expect(mockRpc).toHaveBeenCalledTimes(1));
  rerender(centers[1]);
  await waitFor(() => expect(result.current.status).toBe('ready'));
  await act(async () => resolve(response));
  expect(result.current.rows).toEqual([mall]);
  expect((await mockCache.readPlaces())?.places.map(p => p.id)).toEqual(['mall']);
});

it('stops waiting for an unresponsive directory and offers the last saved contacts', async () => {
  await mockCache.writePlaces({ places: [vet], savedAt: new Date().toISOString() });
  mockResponse.mockReturnValueOnce(new Promise(() => {}));
  jest.useFakeTimers();
  try {
    const { result } = renderHook(() => useRadar(mockCache, centers[0], 5, false));
    await act(async () => jest.advanceTimersByTimeAsync(1));
    expect(result.current.status).toBe('loading');
    await act(async () => jest.advanceTimersByTimeAsync(15000));
    expect(result.current.status).toBe('failed');
    expect(result.current.rows[0]?.phone).toBe(vet.phone);
  } finally {
    jest.useRealTimers();
  }
});

it('falls back for disabled services, errors and a GPS timeout', async () => {
  mockServices.mockResolvedValueOnce(false);
  expect((await detectCenter()).center).toEqual(centers[0]);
  expect(mockPosition).not.toHaveBeenCalled();
  mockPosition.mockRejectedValueOnce(new Error('unavailable'));
  expect((await detectCenter()).notice).toMatch(/unavailable/);
  jest.useFakeTimers();
  try {
    mockPosition.mockReturnValueOnce(new Promise(() => {}));
    const pending = detectCenter();
    await jest.advanceTimersByTimeAsync(10000);
    expect((await pending).center).toEqual(centers[0]);
  } finally {
    jest.useRealTimers();
  }
});

it('uses only foreground coordinates and keeps a manual selection over late GPS', async () => {
  mockPosition.mockResolvedValueOnce({ coords: { latitude: 14.55, longitude: 121.02, altitude: 12 } });
  expect((await detectCenter()).center).toEqual({ label: 'My location', latitude: 14.55, longitude: 121.02 });
  const { result } = renderHook(useSearchCenter);
  await act(async () => {
    const pending = result.current.locate();
    result.current.choose(centers[2]);
    await pending;
  });
  expect(result.current.center).toEqual(centers[2]);
});

describe('Radar list interactions', () => {
  // Control FlatList's deferred render batches while switching filters.
  beforeEach(() => { jest.useFakeTimers(); });
  afterEach(() => { jest.useRealTimers(); });

  it('supports location denial, manual center, expanded radius, search and empty results', async () => {
    mockPermission.mockResolvedValueOnce({ granted: false });
    render(<RadarScreen />);
    expect(await screen.findByText(vet.name)).toBeVisible();
    expect(mockPermission).not.toHaveBeenCalled();
    fireEvent.press(screen.getByLabelText('Use my location'));
    expect(await screen.findByText(/Location permission denied/)).toBeVisible();
    expect(mockPosition).not.toHaveBeenCalled();
    fireEvent.press(screen.getByLabelText('Search area, Mandaluyong'));
    fireEvent.press(screen.getByText('Makati'));
    fireEvent.press(screen.getByText('25 km'));
    await waitFor(() => expect(mockRpc).toHaveBeenLastCalledWith('nearby_pet_places',
      expect.objectContaining({ p_latitude: centers[1].latitude, p_longitude: centers[1].longitude, p_radius_m: 25000 })));
    fireEvent.press(screen.getByText('Accepts GCash'));
    expect(await screen.findByText(vet.name)).toBeVisible();
    expect(screen.queryByText(clinic.name)).toBeNull();
    fireEvent.changeText(screen.getByLabelText('Search places'), 'no match');
    expect(await screen.findByText('No matches within 25 km')).toBeVisible();
    fireEvent.press(screen.getByText('Clear filters'));
    expect(await screen.findByText(clinic.name)).toBeVisible();
  });

  it('recovers from an empty category without losing a multi-word search or refetching', async () => {
    render(<RadarScreen />);
    expect(await screen.findByText(vet.name)).toBeVisible();
    const requests = mockRpc.mock.calls.length;
    fireEvent.changeText(screen.getByLabelText('Search places'), ' circle   animal ');
    fireEvent.press(screen.getByLabelText('Mall / Cafe'));
    expect(screen.getByText('No matches within 5 km')).toBeVisible();
    fireEvent.press(screen.getByLabelText('Show all categories'));
    expect(screen.getByText(vet.name)).toBeVisible();
    expect(screen.queryByText(mall.name)).toBeNull();
    fireEvent.press(screen.getByLabelText('24/7 Emergency Vet'));
    expect(screen.getByText(/listed service/)).toBeVisible();
    fireEvent.press(screen.getByText('Clear filters'));
    expect(screen.getByText(mall.name)).toBeVisible();
    expect(mockRpc).toHaveBeenCalledTimes(requests);
  });
});
