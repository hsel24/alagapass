import { createPet, deletePet, fetchPets, removeAvatar, updatePet, uploadAvatar } from '../lib/api/pets';

const mockBucket = { upload: jest.fn(), remove: jest.fn() };
jest.mock('../lib/api/records', () => ({
  fetchRecords: async () => [{ sticker_path: 'owner/records/proof.enc' }, { sticker_path: null }],
}));
const mockQuery = {
  select: jest.fn().mockReturnThis(),
  insert: jest.fn().mockReturnThis(),
  update: jest.fn().mockReturnThis(),
  delete: jest.fn().mockReturnThis(),
  eq: jest.fn().mockReturnThis(),
  order: jest.fn().mockResolvedValue({ data: [] }),
  single: jest.fn().mockResolvedValue({ data: { id: 'one' } }),
};
const mockStorage = jest.fn(() => mockBucket);
jest.mock('../lib/supabase', () => ({
  getSupabase: () => ({ from: () => mockQuery, storage: { from: mockStorage } }),
}));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'unique' }));
jest.mock('expo-file-system', () => ({
  File: class {
    size = 100;
    arrayBuffer = async () => new ArrayBuffer(this.size);
  },
}));

const input = { name: 'Luna', species: 'Cat', breed: 'Puspin', birth_date: null, avatar_path: null };

it('scopes reads, inserts, updates and deletes to the signed-in owner', async () => {
  expect(await fetchPets('owner')).toEqual([]);
  await createPet('owner', input);
  await updatePet('owner', 'one', input);
  expect(await deletePet('owner', 'one')).toEqual(['owner/records/proof.enc']);
  expect(mockQuery.insert).toHaveBeenCalledWith({ ...input, owner_id: 'owner' });
  expect(mockQuery.update).toHaveBeenCalledWith(input);
  expect(mockQuery.delete).toHaveBeenCalled();
  expect(mockQuery.eq.mock.calls).toEqual([
    ['owner_id', 'owner'],
    ['owner_id', 'owner'], ['id', 'one'],
    ['owner_id', 'owner'], ['id', 'one'],
  ]);
});

it('surfaces denied changes instead of reporting success', async () => {
  mockQuery.single.mockResolvedValueOnce({ error: new Error('No matching pet') });
  await expect(deletePet('owner', 'foreign')).rejects.toThrow('No matching pet');
});

it('uses a fresh filename in the owner folder and restricts removals', async () => {
  mockBucket.upload.mockResolvedValueOnce({ error: null });
  mockBucket.remove.mockResolvedValueOnce({ error: null });
  const photo = { uri: 'file:///test.png', mimeType: 'image/png', width: 40, height: 40 };
  const path = await uploadAvatar('owner', photo);
  expect(mockStorage).toHaveBeenCalledWith('pet-media');
  expect(path).toBe('owner/pets/unique.png');
  expect(mockBucket.upload).toHaveBeenCalledWith(path, expect.any(ArrayBuffer), {
    contentType: 'image/png', upsert: false,
  });
  await expect(uploadAvatar('owner', { ...photo, mimeType: 'image/gif' })).rejects.toThrow(/JPG/);
  await removeAvatar('another', path);
  expect(mockBucket.remove).not.toHaveBeenCalled();
  await removeAvatar('owner', path);
  expect(mockBucket.remove).toHaveBeenCalledWith([path]);
});
