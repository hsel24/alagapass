import { fireEvent, render, screen } from '@testing-library/react-native';

import { QuickPassModal } from '../components/QuickPassModal';
import { hasLocalSticker, inspectSticker } from '../lib/recordMedia';
import type { HealthRecord, Pet } from '../types/database';

const pet: Pet = {
  id: 'luna', owner_id: 'private-owner', name: 'Luna', species: 'Dog', breed: 'Aspin',
  avatar_path: null, birth_date: null, created_at: '2026-01-01T00:00:00Z',
};
const shot: HealthRecord = {
  pet_id: 'luna', id: 'recent', category: 'vaccine', label: 'Anti-Rabies',
  administered_on: '2026-01-01', next_due_on: null, created_at: pet.created_at,
  notes: 'private note', clinic: 'private clinic', vet: 'private vet',
  sticker_path: 'private-owner/records/test.enc', sticker_key: null,
};
const mockSnapshot = { savedAt: pet.created_at, records: [
  { ...shot, id: 'other', pet_id: 'other', label: 'Other pet' },
  { ...shot, id: 'old', administered_on: '2025-01-01', next_due_on: '2025-11-01' },
  { ...shot, id: 'flea', category: 'tick_flea', label: 'Bravecto' },
  { ...shot, id: 'combo', label: '8-in-1', sticker_path: null, next_due_on: '2099-01-01' },
  { ...shot, id: 'incident', category: 'incident', label: 'Scratch', sticker_path: null },
  { ...shot, id: 'visit', category: 'visit', label: 'Vet visit', sticker_path: null },
  shot,
] };
jest.mock('../lib/records', () => ({
  usePassport: () => ({ offline: true, status: 'offline', snapshot: mockSnapshot }),
}));
jest.mock('../lib/recordMedia', () => ({ hasLocalSticker: jest.fn().mockResolvedValue(true), passportAvatar: jest.fn(), inspectSticker: jest.fn() }));

it('restricts the pass to this pet’s newest vaccine entries and only opens a sticker on tap', async () => {
  const close = jest.fn();
  jest.mocked(inspectSticker).mockResolvedValueOnce('data:image/jpeg;base64,AA==');
  render(<QuickPassModal pet={pet} onClose={close} />);
  expect(screen.getByText('Luna')).toBeVisible();
  expect(screen.getByText('Anti-Rabies')).toBeVisible();
  expect(screen.getByText('No due date recorded')).toBeVisible();
  expect(screen.getByText('8-in-1')).toBeVisible();
  expect(screen.getByText('ACTIVE')).toBeVisible();
  expect(screen.getByText(/Offline/)).toBeVisible();
  expect(screen.queryByText(/private|Other pet|Bravecto|2025|Scratch|Vet visit/)).toBeNull();
  expect(await screen.findByText('Saved offline')).toBeVisible();
  expect(inspectSticker).not.toHaveBeenCalled();
  fireEvent.press(screen.getByText('Inspect sticker'));
  expect(await screen.findByLabelText('Vaccine sticker photo')).toBeVisible();
  expect(inspectSticker).toHaveBeenCalledWith(pet.owner_id, shot, true);
  fireEvent.press(screen.getByText('Back to pass'));
  expect(await screen.findByText('Saved offline')).toBeVisible();
  fireEvent.press(screen.getByLabelText('Close pass'));
  expect(close).toHaveBeenCalled();
});

it('does not claim offline proof when the local copy is missing', async () => {
  jest.mocked(inspectSticker).mockClear();
  jest.mocked(hasLocalSticker).mockResolvedValueOnce(false);
  render(<QuickPassModal pet={pet} onClose={jest.fn()} />);
  expect(await screen.findByText('Online only')).toBeVisible();
  expect(screen.queryByText('Saved offline')).toBeNull();
  expect(inspectSticker).not.toHaveBeenCalled();
});
