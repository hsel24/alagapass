import AsyncStorage from '@react-native-async-storage/async-storage';

import * as api from '../lib/api/records';
import { PetCache } from '../lib/cache';
import { dueStatus, latestRecords, manilaToday, priorityVaccine, validDay } from '../lib/passport';
import { careSummary } from '../lib/wellness';
import { Passport } from '../lib/records';
import type { HealthRecord, Pet } from '../types/database';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../lib/api/records', () => ({
  fetchRecords: jest.fn(), createRecord: jest.fn(), updateRecord: jest.fn(),
  deleteRecord: jest.fn(), removeStickers: jest.fn(), uploadSticker: jest.fn(),
}));
jest.mock('../lib/recordMedia', () => ({ syncMedia: jest.fn(), clearMedia: jest.fn() }));

const pet: Pet = {
  id: 'pet', owner_id: 'owner', name: 'Luna', species: 'Dog', breed: 'Aspin',
  avatar_path: null, birth_date: null, created_at: '2026-01-01T00:00:00Z',
};
const input: api.RecordInput = {
  category: 'vaccine', label: 'Anti-Rabies', administered_on: '2026-01-01',
  next_due_on: '2027-01-01', notes: 'private notes', clinic: 'private clinic', vet: 'private vet',
};
const row: HealthRecord = {
  ...input, pet_id: pet.id, id: 'record', created_at: pet.created_at,
  sticker_key: '1'.repeat(64), sticker_path: 'owner/records/00000000-0000-4000-8000-000000000000.enc',
};

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

it('uses the Manila date and inclusive day 0 and 14 boundaries across years', () => {
  const today = manilaToday(new Date('2026-12-17T16:00:00Z'));
  expect(today).toBe('2026-12-18');
  expect(dueStatus('2026-12-17', today)).toBe('OVERDUE');
  expect(dueStatus(today, today)).toBe('DUE_SOON');
  expect(dueStatus('2027-01-01', today)).toBe('DUE_SOON');
  expect(dueStatus('2027-01-02', today)).toBe('ACTIVE');
  expect(dueStatus(null, today)).toBe('UNKNOWN');
  expect(dueStatus('2026-02-29', today)).toBe('UNKNOWN');
  expect(validDay('2028-02-29')).toBe(true);
});

it('uses the last administered dose even if an older dose was entered later', () => {
  const newer = { ...row, administered_on: '2026-06-10', next_due_on: null };
  const older = { ...row, label: ' anti-rabies ', created_at: '2026-10-01T00:00:00Z' };
  expect(latestRecords([older, newer])).toEqual([newer]);
});

it('redacts private fields, scopes snapshots to account and pet, and purges on logout', async () => {
  const cache = new PetCache('owner');
  const snapshot = { records: [row], savedAt: pet.created_at };
  await cache.writeRecords('pet', snapshot);
  const raw = JSON.stringify(await AsyncStorage.multiGet(await AsyncStorage.getAllKeys()));
  expect(raw).not.toContain('private');
  expect(raw).not.toContain(row.sticker_key);
  expect((await cache.readRecords('pet'))?.records[0]?.sticker_path).toBe(row.sticker_path);
  expect(await new PetCache('other').readRecords('pet')).toBeNull();
  expect(await cache.readRecords('another')).toBeNull();
  await expect(cache.writeRecords('another', snapshot)).rejects.toThrow();
  await cache.clear();
  await cache.writeRecords('pet', snapshot);
  expect(await new PetCache('owner').readRecords('pet')).toBeNull();
});

it('supports corrections, deletion, cache-first restart and refresh failure', async () => {
  const cache = new PetCache('owner');
  const passport = new Passport(pet, cache);
  jest.mocked(api.fetchRecords).mockResolvedValueOnce([]);
  await passport.refresh(false);
  const plain = { ...row, sticker_path: null, sticker_key: null };
  jest.mocked(api.createRecord).mockResolvedValueOnce(plain);
  await passport.save(input);
  const edit = { ...input, label: '5-in-1' };
  jest.mocked(api.updateRecord).mockResolvedValueOnce({ ...plain, ...edit });
  await passport.save(edit, plain.id);
  await cache.enqueue(async () => {});
  const restart = new Passport(pet, new PetCache('owner'));
  await restart.refresh(true);
  expect(restart.getState().snapshot?.records[0]?.label).toBe('5-in-1');
  await expect(restart.delete(row.id)).rejects.toThrow();
  jest.mocked(api.fetchRecords).mockRejectedValueOnce(new Error('offline'));
  await restart.refresh(false);
  expect(restart.getState().status).toBe('failed');
  expect(restart.getState().snapshot?.records[0]?.label).toBe('5-in-1');
  jest.mocked(api.deleteRecord).mockResolvedValueOnce(null);
  await passport.delete(row.id);
  await cache.enqueue(async () => {});
  expect((await cache.readRecords('pet'))?.records).toEqual([]);
});

it('does not restore records after a late fetch or a removed pet', async () => {
  const cache = new PetCache('owner');
  await cache.writeRecords('pet', { records: [row], savedAt: pet.created_at });
  const passport = new Passport(pet, cache);
  await passport.refresh(true);
  let finish!: (records: HealthRecord[]) => void;
  jest.mocked(api.fetchRecords).mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
  const pending = passport.refresh(false);
  passport.cancel();
  await cache.pruneRecords([]);
  finish([row]);
  await pending;
  expect(await cache.readRecords('pet')).toBeNull();
});


it('highlights the earliest due vaccine after replacing old doses and ignoring preventives', () => {
  const latest = { ...row, id: 'new', administered_on: '2027-01-01', next_due_on: '2028-01-01' };
  const combo = { ...row, id: 'combo', label: '8-in-1', next_due_on: '2027-04-01' };
  const other = { ...row, category: 'tick_flea' as const, label: 'Bravecto' };
  expect(priorityVaccine([other, row, combo, latest])).toBe(combo);
  expect(priorityVaccine([other])).toBeUndefined();
  expect(priorityVaccine([row, { ...latest, next_due_on: null }])?.id).toBe('new');
});

it('preserves independent visit follow-ups without counting unscheduled events as missing doses', async () => {
  const visit: HealthRecord = { ...row, category: 'visit', label: 'Vet visit', sticker_path: null,
    sticker_key: null, next_due_on: '2026-01-05' };
  const second = { ...visit, id: 'later', administered_on: '2026-01-02', next_due_on: '2026-01-12' };
  const incident: HealthRecord = { ...visit, id: 'bite', category: 'incident', label: 'Bite', next_due_on: null };
  const cache = new PetCache(pet.owner_id);
  await cache.writeRecords(pet.id, { savedAt: pet.created_at, records: [second, incident, visit] });
  const saved = await cache.readRecords(pet.id);
  expect(saved?.records).toHaveLength(3);
  expect(JSON.stringify(saved)).not.toContain('private');
  const summary = careSummary(saved?.records ?? [], '2026-01-06');
  expect(summary).toMatchObject({ overdue: 1, soon: 1, undated: 0 });
  expect(summary.dated.map(item => item.id)).toEqual(['record', 'later']);
  expect(summary.dated[0]?.label).toMatch(/^Vet visit follow-up/);
  expect(priorityVaccine([visit, incident])).toBeUndefined();
  await expect(cache.writeRecords(pet.id, { savedAt: pet.created_at,
    records: [{ ...incident, label: 'private notes' }] })).rejects.toThrow();
});
