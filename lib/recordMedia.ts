import { AESEncryptionKey, AESSealedData, aesDecryptAsync } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';

import type { HealthRecord, Pet } from '../types/database';
import { avatarUrl } from './api/pets';
import type { Upload } from './api/records';

function folder(userId: string, petId?: string) {
  if (![userId, petId ?? 'all'].every(id => /^[a-zA-Z0-9_-]+$/.test(id))) {
    throw new Error('Invalid media folder');
  }
  const root = new Directory(Paths.document, 'alagapass', userId);
  return petId ? new Directory(root, petId) : root;
}

function nameFor(path: string) {
  const name = path.split('/').pop();
  if (!name || !/^[a-zA-Z0-9_-]+\.(enc|png|webp|jpe?g)$/i.test(name)) {
    throw new Error('Invalid photo path');
  }
  return name;
}

const keyId = (userId: string, file: File) => 'alagapass.' + userId + '.' + file.name;

async function removeFile(userId: string, file: File) {
  if (file.name.endsWith('.enc')) await SecureStore.deleteItemAsync(keyId(userId, file));
  if (file.exists) file.delete();
}

export async function clearMedia(userId: string, petId?: string) {
  const dir = folder(userId, petId);
  if (!dir.exists) return;
  for (const item of dir.list()) {
    if (item instanceof File) await removeFile(userId, item);
    else await clearMedia(userId, item.name);
  }
  if (dir.exists) dir.delete();
}

export function passportAvatar(pet: Pet) {
  if (!pet.avatar_path) return undefined;
  const file = new File(folder(pet.owner_id, pet.id), nameFor(pet.avatar_path));
  return file.exists ? file.uri : avatarUrl(pet.avatar_path);
}

async function download(path: string) {
  const response = await fetch(avatarUrl(path));
  if (!response.ok) throw new Error('Photo unavailable');
  return new Uint8Array(await response.arrayBuffer());
}

// Downloads happen outside the write queue so a slow connection cannot block logout.
export async function syncMedia(
  pet: Pet, records: HealthRecord[], uploaded: Upload | undefined,
  commit: (operation: () => Promise<void>) => Promise<void>,
) {
  const dir = folder(pet.owner_id, pet.id);
  const files: { path: string; key?: string }[] = records.flatMap(row => row.sticker_path && row.sticker_key
    ? [{ path: row.sticker_path, key: row.sticker_key }] : []);
  if (pet.avatar_path) files.push({ path: pet.avatar_path });
  const keep = new Set(files.map(photo => nameFor(photo.path)));
  await commit(async () => {
    if (!dir.exists) return;
    for (const item of dir.list()) {
      if (item instanceof File && !keep.has(item.name)) await removeFile(pet.owner_id, item);
    }
  });
  let failed = false;
  for (const { path, key } of files) {
    const file = new File(dir, nameFor(path));
    try {
      const bytes = file.exists ? null : uploaded?.path === path ? uploaded.bytes : await download(path);
      await commit(async () => {
        if (bytes) {
          dir.create({ intermediates: true, idempotent: true });
          file.create({ overwrite: true });
          file.write(bytes);
        }
        if (key) await SecureStore.setItemAsync(keyId(pet.owner_id, file), key);
      });
    } catch {
      failed = true;
    }
  }
  if (failed) throw new Error('Some photos could not be saved offline.');
}

// Decrypted JPEG data lives only in the open viewer.
export async function inspectSticker(userId: string, row: HealthRecord, offline: boolean) {
  const path = row.sticker_path;
  if (!path?.startsWith(userId + '/records/')) throw new Error('Missing sticker');
  const file = new File(folder(userId, row.pet_id), nameFor(path));
  const key = row.sticker_key ?? await SecureStore.getItemAsync(keyId(userId, file));
  if (!key || (!file.exists && offline)) throw new Error('Sticker unavailable offline');
  const bytes = file.exists ? await file.bytes() : await download(path);
  const secret = await AESEncryptionKey.import(key, 'hex');
  const base64 = await aesDecryptAsync(AESSealedData.fromCombined(bytes), secret, { output: 'base64' });
  return 'data:image/jpeg;base64,' + base64;
}


export async function hasLocalSticker(userId: string, row: HealthRecord) {
  const path = row.sticker_path;
  if (!path?.startsWith(userId + '/records/')) return false;
  const file = new File(folder(userId, row.pet_id), nameFor(path));
  if (!file.exists || file.size <= 28) return false;
  const key = await SecureStore.getItemAsync(keyId(userId, file));
  return !!key && /^[0-9a-f]{64}$/i.test(key) && (!row.sticker_key || key === row.sticker_key);
}
