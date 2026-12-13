import { uploadSticker } from '../lib/api/records';
import { hasLocalSticker, inspectSticker, syncMedia } from '../lib/recordMedia';
import type { Pet } from '../types/database';

// Exercise Expo's AES implementation with Web Crypto in Jest, without native modules.
jest.mock('expo-crypto/build/aes/ExpoCryptoAES', () =>
  jest.requireActual('expo-crypto/build/aes/ExpoCryptoAES.web'),
);
jest.mock('expo-crypto', () => ({
  ...jest.requireActual('expo-crypto/build/aes'),
  randomUUID: () => '00000000-0000-4000-8000-000000000001',
}));
const mockUpload = jest.fn().mockResolvedValue({ error: null });
const mockStorage = jest.fn(() => ({ upload: mockUpload }));
jest.mock('../lib/supabase', () => ({ getSupabase: () => ({ storage: { from: mockStorage } }) }));
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  ImageManipulator: {
    manipulate: () => ({ renderAsync: async () => ({ saveAsync: async () => ({ uri: 'crop.jpg' }) }) }),
  },
}));
const mockKeys = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  setItemAsync: async (name: string, value: string) => mockKeys.set(name, value),
  getItemAsync: async (name: string) => mockKeys.get(name),
}));
const mockFiles = new Map<string, Uint8Array>();
jest.mock('expo-file-system', () => ({
  Paths: { document: 'documents' },
  Directory: class { create() {} },
  File: class {
    name: string;
    constructor(...parts: string[]) { this.name = parts.at(-1)!; }
    get size() { return mockFiles.get(this.name)?.byteLength ?? 0; }
    get exists() { return mockFiles.has(this.name); }
    async bytes() { return mockFiles.get(this.name); }
    delete() { mockFiles.delete(this.name); }
    create() {}
    write(data: Uint8Array) { mockFiles.set(this.name, data); }
  },
}));

it('uploads ciphertext only, reopens offline with a protected key, and rejects tampering', async () => {
  Object.defineProperty(globalThis, 'crypto', { value: jest.requireActual('node:crypto').webcrypto, configurable: true });
  const original = new Uint8Array([1, 2, 3]);
  mockFiles.set('crop.jpg', original);
  const upload = await uploadSticker('owner', { uri: 'image', height: 200, width: 200 });
  expect(mockStorage).toHaveBeenCalledWith('pet-media');
  expect(upload.path).toMatch(/^owner\/records\/.+\.enc$/);
  expect(upload.key).toMatch(/^[0-9a-f]{64}$/);
  expect(mockUpload).toHaveBeenCalledWith(upload.path, upload.bytes.slice().buffer,
    { contentType: 'application/octet-stream', upsert: false });
  expect(upload.bytes).not.toEqual(original);
  expect(mockFiles.has('crop.jpg')).toBe(false);
  const pet: Pet = {
    id: 'pet', owner_id: 'owner', name: 'Ming', species: 'Cat', breed: null,
    avatar_path: null, birth_date: null, created_at: '2026-01-01T00:00:00Z',
  };
  const row = {
    id: 'one', pet_id: 'pet', category: 'vaccine' as const, label: 'Anti-Rabies',
    sticker_path: upload.path, sticker_key: upload.key, administered_on: '2026-01-01',
    next_due_on: null, clinic: null, vet: null, notes: null, created_at: pet.created_at,
  };
  expect(await hasLocalSticker('owner', row)).toBe(false);
  await syncMedia(pet, [row], upload, operation => operation());
  const offline = { ...row, sticker_key: null };
  expect(await hasLocalSticker('owner', offline)).toBe(true);
  expect(await hasLocalSticker('other', offline)).toBe(false);
  expect(await inspectSticker('owner', offline, true)).toBe('data:image/jpeg;base64,AQID');
  await expect(inspectSticker('other', offline, true)).rejects.toThrow();
  const keys = new Map(mockKeys);
  mockKeys.clear();
  expect(await hasLocalSticker('owner', offline)).toBe(false);
  keys.forEach((key, id) => mockKeys.set(id, key));
  upload.bytes[0] = upload.bytes[0]! ^ 1;
  await expect(inspectSticker('owner', offline, true)).rejects.toThrow();
});
