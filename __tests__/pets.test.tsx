import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import * as api from '../lib/api/pets';
import { PetCache } from '../lib/cache';
import { PetsProvider, usePets } from '../lib/pets';
import { defaultBreed, validBirthDate } from '../lib/profile';
import type { Pet } from '../types/database';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-network', () => ({ useNetworkState: () => ({ isConnected: true }) }));
jest.mock('../lib/api/pets', () => ({
  fetchPets: jest.fn(), createPet: jest.fn(), updatePet: jest.fn(), deletePet: jest.fn(),
  removeAvatar: jest.fn(), uploadAvatar: jest.fn(),
}));

const owner = 'user-a';
const input: api.PetInput = {
  name: 'Luna', species: 'Dog', breed: 'Aspin', birth_date: null, avatar_path: null,
};
const pet: Pet = { ...input, owner_id: owner, id: 'pet-1', created_at: '2026-01-01T01:00:00Z' };
const snapshot = { pets: [pet], savedAt: '2026-01-02T01:00:00Z' };

function mount(cache: PetCache) {
  return renderHook(usePets, {
    wrapper: ({ children }: { children: ReactNode }) => <PetsProvider cache={cache}>{children}</PetsProvider>,
  });
}

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

it('isolates snapshots and treats corrupt, wrong-owner and stale-schema data as a miss', async () => {
  const cache = new PetCache(owner);
  await cache.write(snapshot);
  expect(await new PetCache('user-b').read()).toBeNull();
  expect(await cache.read()).toEqual(snapshot);
  const [key] = await AsyncStorage.getAllKeys();
  if (!key) throw new Error('Missing snapshot');
  for (const raw of [
    '{', JSON.stringify({ ...snapshot, version: 2, userId: owner }),
    JSON.stringify({ ...snapshot, version: 1, userId: owner, pets: [{ ...pet, owner_id: 'user-b' }] }),
  ]) {
    await AsyncStorage.setItem(key, raw);
    expect(await cache.read()).toBeNull();
  }
});

it('renders the snapshot before a slow request, keeps it on failure and blocks edits', async () => {
  const cache = new PetCache(owner);
  await cache.write(snapshot);
  let reject!: () => void;
  jest.mocked(api.fetchPets).mockReturnValueOnce(new Promise((_, fail) => { reject = fail; }));
  const { result } = mount(cache);
  await waitFor(() => expect(result.current.snapshot).toEqual(snapshot));
  await act(async () => reject());
  expect(result.current.readOnly).toBe(true);
  await expect(result.current.savePet(undefined, input)).rejects.toThrow(/Reconnect/);
  expect(api.createPet).not.toHaveBeenCalled();
  expect(await cache.read()).toEqual(snapshot);
});

it('discards a late response after sign-out even when storage writes were pending', async () => {
  const cache = new PetCache(owner);
  let finish!: (rows: Pet[]) => void;
  jest.mocked(api.fetchPets).mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
  const { unmount } = mount(cache);
  await waitFor(() => expect(api.fetchPets).toHaveBeenCalledWith(owner));
  const pending = cache.write(snapshot);
  unmount();
  await Promise.all([pending, cache.clear()]);
  finish([pet]);
  await cache.write(snapshot);
  expect(await new PetCache(owner).read()).toBeNull();
});

it('persists confirmed changes and removes a deleted pet from offline reads', async () => {
  const cache = new PetCache(owner);
  jest.mocked(api.fetchPets).mockResolvedValueOnce([]);
  jest.mocked(api.createPet).mockResolvedValueOnce(pet);
  jest.mocked(api.updatePet).mockResolvedValueOnce({ ...pet, name: 'Sol' });
  jest.mocked(api.deletePet).mockResolvedValueOnce(undefined);
  const { result } = mount(cache);
  await waitFor(() => expect(result.current.readOnly).toBe(false));
  await act(async () => result.current.savePet(undefined, input));
  expect((await cache.read())?.pets).toEqual([pet]);
  await act(async () => result.current.savePet(pet, { ...input, name: 'Sol' }));
  expect((await cache.read())?.pets[0]?.name).toBe('Sol');
  await act(async () => result.current.deletePet(pet));
  expect(api.deletePet).toHaveBeenCalledWith(owner, pet.id);
  expect((await cache.read())?.pets).toEqual([]);
});

it('uses Philippine breed defaults and validates dates against Manila midnight', () => {
  expect(defaultBreed('Dog')).toBe('Aspin');
  expect(defaultBreed('Cat')).toBe('Puspin');
  expect(validBirthDate('2026-02-29')).toBe(false);
  expect(validBirthDate('2026-01-02', new Date('2026-01-01T16:00:00Z'))).toBe(true);
  expect(validBirthDate('2026-01-02', new Date('2026-01-01T15:59:59Z'))).toBe(false);
});
