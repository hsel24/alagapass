import { createStore, delMany, get, keys, set } from 'idb-keyval';

import type { HealthRecord, Pet } from '../types/database';
import { avatarUrl } from './api/pets';
import type { Upload } from './api/records';

type Proof = { bytes: Uint8Array; key: CryptoKey };
let store: ReturnType<typeof createStore> | undefined;
const proofs = () => store ??= createStore('alagapass-media-v1', 'stickers');

export function passportAvatar(pet: Pet) {
  return pet.avatar_path ? avatarUrl(pet.avatar_path) : undefined;
}

async function prune(prefix: string, keep = new Set<string>()) {
  const ids = await keys<string>(proofs());
  await delMany(ids.filter(id => id.startsWith(prefix) && !keep.has(id)), proofs());
}

export function clearMedia(userId: string, petId?: string) {
  return prune(petId ? userId + '/' + petId + '/' : userId + '/');
}

async function loadProof(path: string, hex: string, upload?: Upload): Promise<Proof> {
  if (!/^[0-9a-f]{64}$/i.test(hex)) throw new Error('Invalid sticker key');
  const raw = Uint8Array.from(hex.match(/../g)!, pair => parseInt(pair, 16));
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  if (upload?.path === path) return { key, bytes: upload.bytes };
  const response = await fetch(avatarUrl(path));
  if (!response.ok) throw new Error('Photo unavailable');
  return { key, bytes: new Uint8Array(await response.arrayBuffer()) };
}

export async function syncMedia(
  pet: Pet, records: HealthRecord[], uploaded: Upload | undefined,
  commit: (operation: () => Promise<void>) => Promise<void>,
) {
  const prefix = pet.owner_id + '/' + pet.id + '/';
  const photos = records.flatMap(row =>
    row.pet_id === pet.id && row.sticker_path?.startsWith(pet.owner_id + '/records/') && row.sticker_key
      ? [{ path: row.sticker_path, hex: row.sticker_key }] : []);
  await commit(() => prune(prefix, new Set(photos.map(photo => prefix + photo.path))));
  let failed = false;
  for (const { path, hex } of photos) {
    try {
      const id = prefix + path;
      if (await get<Proof>(id, proofs())) continue;
      const proof = await loadProof(path, hex, uploaded);
      await commit(() => set(id, proof, proofs()));
    } catch {
      failed = true;
    }
  }
  if (failed) throw new Error('Some photos could not be saved offline.');
}

export async function inspectSticker(userId: string, row: HealthRecord, offline: boolean) {
  const path = row.sticker_path;
  if (!path?.startsWith(userId + '/records/')) throw new Error('Missing sticker');
  const cached = await get<Proof>(userId + '/' + row.pet_id + '/' + path, proofs()).catch(() => null);
  const proof = cached ?? (!offline && row.sticker_key ? await loadProof(path, row.sticker_key) : null);
  if (!proof) throw new Error('Sticker unavailable offline');

  // Expo AES combined data is a 12-byte IV followed by ciphertext and the GCM tag.
  const { bytes, key } = proof;
  const jpeg = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, key, bytes.slice(12));
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(new Blob([jpeg], { type: 'image/jpeg' }));
  });
}


export async function hasLocalSticker(userId: string, row: HealthRecord) {
  const path = row.sticker_path;
  if (!path?.startsWith(userId + '/records/')) return false;
  const proof = await get<Proof>(userId + '/' + row.pet_id + '/' + path, proofs());
  return !!proof && proof.bytes.length > 28 && proof.key.algorithm.name === 'AES-GCM' && proof.key.usages.includes('decrypt');
}
