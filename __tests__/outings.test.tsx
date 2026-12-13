import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';

import { FurparentTools } from '../components/FurparentTools';
import * as api from '../lib/api/outings';
import { PetCache } from '../lib/cache';
import { changeList, cleanDetails, emergencySummary, emptyOuting, isOuting, presets } from '../lib/outings';
import * as vault from '../lib/outingVault';
import type { Pet } from '../types/database';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('../lib/recordMedia', () => ({ clearMedia: jest.fn() }));
jest.mock('../lib/api/outings', () => ({ fetchOuting: jest.fn(), saveOuting: jest.fn() }));
jest.mock('../lib/outingVault', () => ({ seal: jest.fn(), unseal: jest.fn(), forget: jest.fn() }));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn() }));
let mockOffline = false;
jest.mock('../lib/pets', () => ({ usePets: () => ({ offline: mockOffline, readOnly: mockOffline }) }));

const pet: Pet = {
  id: 'pet', owner_id: 'owner', name: 'Luna', species: 'Dog', breed: 'Aspin',
  birth_date: null, avatar_path: null, created_at: '2026-01-01T01:00:00Z',
};
const outing = {
  ...emptyOuting(pet.id), revision: 1, contact_phone: '+63 917 123 4567', tag_id: 'TAG-42',
  markings: 'White patch', medical_notes: 'Owner note', custom_items: ['Treats'], checked_items: ['Treats'],
};
const snapshot = { savedAt: pet.created_at, outing };
const summary = [
  'Lost pet / emergency', 'Luna · Dog · Aspin', 'Emergency contact: +63 917 123 4567',
  'Microchip / tag ID: TAG-42', 'Distinctive markings: White patch', 'Medical / allergy notes: Owner note',
].join('\n');

beforeEach(async () => {
  jest.clearAllMocks();
  mockOffline = false;
  await AsyncStorage.clear();
  jest.mocked(api.fetchOuting).mockResolvedValue(outing);
  jest.mocked(vault.seal).mockResolvedValue('sealed');
  jest.mocked(vault.unseal).mockResolvedValue(JSON.stringify({ ...snapshot, userId: 'owner', version: 1 }));
});

it('toggles checks independently, preserves custom items on reset and drops checks on removal', () => {
  const list = changeList(outing, { type: 'toggle', label: 'Water & Bowl' });
  expect(list.checked_items).toEqual(['Treats', 'Water & Bowl']);
  expect(changeList(list, { type: 'toggle', label: 'Treats' }).checked_items).toEqual(['Water & Bowl']);
  expect(changeList(list, { type: 'remove', label: 'Treats' })).toEqual({ checked_items: ['Water & Bowl'], custom_items: [] });
  expect(changeList(list, { type: 'reset' })).toEqual({ checked_items: [], custom_items: ['Treats'] });
  expect(outing.checked_items).toEqual(['Treats']);
});

it('normalizes custom labels and rejects blanks, duplicates, unknown checks and preset removal', () => {
  expect(changeList(outing, { type: 'add', label: '  Mall   pass  ' }).custom_items).toEqual(['Treats', 'Mall pass']);
  for (const label of [' ', 'TREATS', ' updated   anti-rabies ', 'x'.repeat(81)]) {
    expect(() => changeList(outing, { type: 'add', label })).toThrow();
  }
  expect(() => changeList(outing, { type: 'remove', label: 'Pet Diapers' })).toThrow();
  expect(() => changeList(outing, { type: 'toggle', label: 'Unknown' })).toThrow();
  expect(presets).toHaveLength(5);
  expect(isOuting({ ...outing, checked_items: ['Unknown'] }, 'pet')).toBe(false);
});

it('formats only identity and nonblank emergency fields, flattening line breaks', () => {
  expect(emergencySummary(pet, outing)).toBe(summary);
  expect(emergencySummary({ ...pet, breed: null }, {
    ...emptyOuting('pet'), markings: '  White\npatch ', medical_notes: '   ',
  })).toBe('Lost pet / emergency\nLuna · Dog\nDistinctive markings: White patch');
  expect(cleanDetails(outing).contact_phone).toBe(outing.contact_phone);
  expect(() => cleanDetails({ ...outing, contact_phone: 'call me' })).toThrow();
  expect(cleanDetails(emptyOuting('pet')).contact_phone).toBe('');
});

it('scopes sealed snapshots to account and pet, rejects damaged copies, and clears retired keys', async () => {
  const cache = new PetCache('owner');
  await cache.writeOuting('pet', snapshot);
  expect(await AsyncStorage.getItem('@alagapass/outings/v1/owner/pet')).toBe('sealed');
  expect(await cache.readOuting('pet')).toEqual(snapshot);
  expect(await cache.readOuting('other')).toBeNull();
  expect(await new PetCache('someone').readOuting('pet')).toBeNull();
  await expect(cache.writeOuting('other', snapshot)).rejects.toThrow();
  jest.mocked(vault.unseal).mockRejectedValueOnce(new Error());
  expect(await cache.readOuting('pet')).toBeNull();
  await cache.pruneRecords([]);
  expect(await cache.readOuting('pet')).toBeNull();
  await cache.writeOuting('pet', snapshot);
  await cache.clear();
  expect(vault.forget).toHaveBeenCalledTimes(2);
  await cache.writeOuting('pet', snapshot);
  expect(await new PetCache('owner').readOuting('pet')).toBeNull();
});

it('keeps the last confirmed checkmarks on a failed update and allows retry', async () => {
  jest.mocked(api.saveOuting).mockRejectedValueOnce(new Error());
  render(<FurparentTools pet={pet} cache={new PetCache('owner')} />);
  fireEvent.press(await screen.findByLabelText('Mall & Travel Readiness Checklist'));
  fireEvent.press(screen.getByLabelText('Pet Diapers'));
  expect(await screen.findByText(/Could not confirm changes/)).toBeVisible();
  expect(screen.getByLabelText('Pet Diapers')).toBeDisabled();
  expect(screen.getByLabelText('Treats')).toBeChecked();
  expect(screen.getByLabelText('Pet Diapers')).not.toBeChecked();
  fireEvent.press(screen.getByLabelText('Refresh tools'));
  await waitFor(() => expect(screen.getByLabelText('Pet Diapers')).toBeEnabled());
});

it('allows explicit copying of a cached card offline with a manual fallback and no network writes', async () => {
  const cache = new PetCache('owner');
  await cache.writeOuting('pet', snapshot);
  mockOffline = true;
  jest.mocked(Clipboard.setStringAsync).mockRejectedValueOnce(new Error()).mockResolvedValueOnce(true);
  render(<FurparentTools pet={pet} cache={cache} />);
  fireEvent.press(await screen.findByLabelText('Lost-Pet & Emergency Details'));
  expect(screen.getByLabelText('Edit emergency details')).toBeDisabled();
  expect(Clipboard.setStringAsync).not.toHaveBeenCalled();
  fireEvent.press(screen.getByLabelText('Copy Emergency Summary'));
  expect(await screen.findByText(/Clipboard unavailable/)).toBeVisible();
  fireEvent.press(screen.getByLabelText('Copy Emergency Summary'));
  expect(await screen.findByText('Emergency summary copied.')).toBeVisible();
  expect(Clipboard.setStringAsync).toHaveBeenCalledWith(summary);
  expect(api.fetchOuting).not.toHaveBeenCalled();
  expect(api.saveOuting).not.toHaveBeenCalled();
});
