import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react-native';

import { WellnessTracker } from '../components/WellnessTracker';
import * as api from '../lib/api/wellness';
import { PetCache } from '../lib/cache';
import { manilaToday } from '../lib/passport';
import { useWellness } from '../lib/useWellness';
import { careSummary, displayKg, displayPHP, parseUnits, wellnessSummary } from '../lib/wellness';
import type { HealthRecord, WellnessEntry } from '../types/database';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('../lib/recordMedia', () => ({ clearMedia: jest.fn() }));
jest.mock('../lib/api/wellness', () => ({
  fetchWellness: jest.fn(), addWellness: jest.fn(), removeWellness: jest.fn(),
}));
let mockOffline = false;
jest.mock('../lib/pets', () => ({ usePets: () => ({ offline: mockOffline, readOnly: mockOffline }) }));

const base = { pet_id: 'pet', logged_on: '2026-01-01', created_at: '2026-01-01T04:00:00Z' };
const expense: WellnessEntry = {
  ...base, id: 'bill', kind: 'expense', weight_g: null, amount_centavos: 15100, category: 'Food', note: 'Private note',
};
const weight: WellnessEntry = {
  ...base, id: 'kg', kind: 'weight', weight_g: 7325, amount_centavos: null, category: null, note: null,
};
const snapshot = { savedAt: base.created_at, entries: [expense, weight] };

beforeEach(async () => {
  mockOffline = false;
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

it('parses kg and pesos without rounding away excess precision or accepting malformed amounts', () => {
  expect(parseUnits(' 7.325 ', 'weight')).toBe(7325);
  expect(parseUnits('0.001', 'weight')).toBe(1);
  expect(parseUnits('1,015.30', 'expense')).toBe(101530);
  expect(parseUnits('0.29', 'expense')).toBe(29);
  for (const input of ['', '0', '-3', '1e5', '1,23', '0.009', '21474836.48', 'NaN']) {
    expect(parseUnits(input, 'expense')).toBeNull();
  }
  expect(parseUnits('1.0001', 'weight')).toBeNull();
  expect(displayKg(7325)).toBe('7.325 kg');
  expect(displayPHP(15100)).toBe('₱151.00');
});

it('uses measured day then creation time for changes and Manila year-month for exact totals', () => {
  const entries = [expense, weight,
    { ...weight, id: 'older', logged_on: '2025-12-31', weight_g: 7000, created_at: '2026-01-03T00:00:00Z' },
    { ...weight, id: 'later', weight_g: 7020, created_at: '2026-01-01T06:00:00Z' },
    { ...expense, id: 'last-year', logged_on: '2025-01-01', amount_centavos: 99 },
    { ...expense, id: 'dec', logged_on: '2025-12-31', amount_centavos: 23 },
    { ...expense, id: 'new', amount_centavos: 29 },
  ];
  const summary = wellnessSummary(entries, manilaToday(new Date('2025-12-31T16:00:00Z')));
  expect(summary.weights.map(w => w.id)).toEqual(['later', 'kg', 'older']);
  expect(summary).toMatchObject({ change: -305, monthly: 15129, total: 15251 });
  expect(wellnessSummary([weight]).change).toBeNull();
  expect(wellnessSummary([])).toMatchObject({ monthly: 0, total: 0, weights: [] });
});

it('counts only latest doses, includes days 0 and 14, and keeps undated care separate', () => {
  function care(label: string, category: HealthRecord['category'], due: string | null): HealthRecord {
    return { ...base, id: label, label, category, administered_on: '2025-12-15', next_due_on: due,
      clinic: null, vet: null, notes: null, sticker_path: null, sticker_key: null };
  }
  const summary = careSummary([
    { ...care('Anti-Rabies', 'vaccine', '2025-12-31'), administered_on: '2025-01-01' },
    care('anti-rabies', 'vaccine', '2026-01-16'),
    care('NexGard', 'tick_flea', '2026-01-15'),
    care('Deworming', 'deworming', '2025-12-31'),
    care('5-in-1', 'vaccine', '2026-01-01'),
    care('Bravecto', 'tick_flea', null),
  ], '2026-01-01');
  expect(summary).toMatchObject({ soon: 2, overdue: 1, undated: 1 });
  expect(summary.dated.map(item => item.status)).toEqual(['OVERDUE', 'DUE_SOON', 'DUE_SOON', 'ACTIVE']);
});

it('isolates owners and pets, strips notes, ignores corrupt data and retires deleted caches', async () => {
  const a = new PetCache('a');
  const b = new PetCache('b');
  await a.writeWellness('pet', snapshot);
  expect(await b.readWellness('pet')).toBeNull();
  expect(await a.readWellness('other')).toBeNull();
  await expect(a.writeWellness('other', snapshot)).rejects.toThrow();
  const key = '@alagapass/wellness/v1/a/pet';
  const raw = await AsyncStorage.getItem(key);
  expect(raw).not.toContain('Private note');
  expect((await a.readWellness('pet'))?.entries[0]?.note).toBeNull();
  await AsyncStorage.setItem(key, String(raw).replace('15100', '-1'));
  expect(await a.readWellness('pet')).toBeNull();
  await a.writeWellness('pet', snapshot);
  await b.writeWellness('pet', snapshot);
  await a.pruneRecords([]);
  expect(await a.readWellness('pet')).toBeNull();
  expect(await b.readWellness('pet')).not.toBeNull();
  await b.clear();
  await b.writeWellness('pet', snapshot);
  expect(await new PetCache('b').readWellness('pet')).toBeNull();
});

it('reads offline without requests, keeps saved history on failure, then refreshes and persists deletion', async () => {
  const cache = new PetCache('a');
  await cache.writeWellness('pet', snapshot);
  mockOffline = true;
  const { result, rerender } = renderHook(() => useWellness(cache, 'pet'));
  await waitFor(() => expect(result.current.snapshot?.entries).toHaveLength(2));
  expect(api.fetchWellness).not.toHaveBeenCalled();
  await expect(result.current.add(weight)).rejects.toThrow();
  expect(api.addWellness).not.toHaveBeenCalled();
  jest.mocked(api.fetchWellness).mockRejectedValueOnce(new Error()).mockResolvedValue([weight]);
  mockOffline = false;
  rerender({});
  await waitFor(() => expect(api.fetchWellness).toHaveBeenCalledTimes(1));
  expect(result.current.readOnly).toBe(true);
  expect(result.current.snapshot?.entries).toHaveLength(2);
  act(() => result.current.retry());
  await waitFor(() => expect(result.current.readOnly).toBe(false));
  expect(result.current.snapshot?.entries).toEqual([weight]);
  await act(async () => result.current.remove('kg'));
  expect(api.removeWellness).toHaveBeenCalledWith('pet', 'kg');
  expect((await cache.readWellness('pet'))?.entries).toEqual([]);
});

it('keeps a failed expense draft, then shows the confirmed amount and stores only its summary', async () => {
  const cache = new PetCache('a');
  jest.mocked(api.fetchWellness).mockResolvedValue([]);
  jest.mocked(api.addWellness).mockRejectedValueOnce(new Error()).mockResolvedValue(expense);
  render(<WellnessTracker cache={cache} petId="pet" />);
  fireEvent.press(await screen.findByText('Expense log'));
  fireEvent.press(screen.getByLabelText('Log expense'));
  const save = () => fireEvent.press(screen.getByLabelText('Save expense'));
  fireEvent.changeText(screen.getByLabelText('Amount (₱)'), '151.00');
  fireEvent.changeText(screen.getByLabelText('Date (YYYY-MM-DD)'), '2999-02-01');
  save();
  expect(screen.getByText(/earlier date/)).toBeVisible();
  expect(api.addWellness).not.toHaveBeenCalled();
  fireEvent.changeText(screen.getByLabelText('Date (YYYY-MM-DD)'), '2026-01-01');
  fireEvent.press(screen.getByText('Food'));
  fireEvent.changeText(screen.getByLabelText('Note (optional)'), ' Private note ');
  save();
  expect(await screen.findByText(/Could not confirm/)).toBeVisible();
  expect((await cache.readWellness('pet'))?.entries).toEqual([]);
  save();
  expect(await screen.findByText('Private note')).toBeVisible();
  expect(api.addWellness).toHaveBeenLastCalledWith('pet', expect.objectContaining({
    category: 'Food', amount_centavos: 15100, logged_on: '2026-01-01', note: 'Private note',
  }));
  expect((await cache.readWellness('pet'))?.entries).toEqual([{ ...expense, note: null }]);
});
