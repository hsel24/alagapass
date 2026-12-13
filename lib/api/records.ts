import { AESEncryptionKey, aesEncryptAsync, randomUUID } from 'expo-crypto';
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { ImagePickerAsset } from 'expo-image-picker';
import { Platform } from 'react-native';

import type { HealthRecord } from '../../types/database';
import { getSupabase } from '../supabase';

export type RecordInput = Omit<HealthRecord, 'id' | 'pet_id' | 'created_at' | 'sticker_key' | 'sticker_path'>;
type Proof = Pick<HealthRecord, 'sticker_path' | 'sticker_key'>;
export type Upload = { path: string; key: string; bytes: Uint8Array };

const media = () => getSupabase().storage.from('pet-media');

export async function fetchRecords(petId: string): Promise<HealthRecord[]> {
  const rows: HealthRecord[] = [];
  // Keep older doses even when a PostgREST response is capped.
  const size = 250;
  for (;;) {
    const { data, error } = await getSupabase().from('health_records').select('*')
      .eq('pet_id', petId).order('administered_on', { ascending: false })
      .order('created_at', { ascending: false }).order('id')
      .range(rows.length, rows.length + size - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < size) return rows;
  }
}

export async function createRecord(petId: string, input: RecordInput & Proof): Promise<HealthRecord> {
  const { data, error } = await getSupabase().from('health_records')
    .insert({ ...input, pet_id: petId }).select().single();
  if (error) throw error;
  return data;
}

export async function updateRecord(petId: string, id: string, input: RecordInput & Proof): Promise<HealthRecord> {
  const { data, error } = await getSupabase().from('health_records')
    .update(input).eq('pet_id', petId).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteRecord(petId: string, id: string) {
  const { data, error } = await getSupabase().from('health_records')
    .delete().eq('pet_id', petId).eq('id', id).select('sticker_path').single();
  if (error) throw error;
  return data.sticker_path;
}

export async function uploadSticker(userId: string, asset: ImagePickerAsset): Promise<Upload> {
  const image = ImageManipulator.manipulate(asset.uri);
  if (Math.max(asset.width, asset.height) > 1800) {
    image.resize(asset.width > asset.height ? { width: 1800 } : { height: 1800 });
  }
  const rendered = await image.renderAsync();
  const jpeg = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });
  const secret = await AESEncryptionKey.generate();
  const sealed = await aesEncryptAsync(await readCrop(jpeg.uri), secret);
  const bytes = await sealed.combined();
  if (bytes.length > 5 * 1024 * 1024) throw new Error('Sticker exceeds 5 MB.');
  const key = await secret.encoded('hex');
  const path = `${userId}/records/${randomUUID()}.enc`;
  const { error } = await media().upload(path, bytes.slice().buffer, {
    contentType: 'application/octet-stream', upsert: false,
  });
  if (error) throw error;
  return { path, key: key.toLowerCase(), bytes };
}

async function readCrop(uri: string) {
  // The web image manipulator returns an object URL instead of a native file.
  if (Platform.OS === 'web') {
    try {
      return new Uint8Array(await (await fetch(uri)).arrayBuffer());
    } finally {
      URL.revokeObjectURL(uri);
    }
  }
  const file = new File(uri);
  try {
    return await file.bytes();
  } finally {
    if (file.exists) file.delete();
  }
}

export async function removeStickers(userId: string, paths: string[]) {
  const owned = paths.filter(path => path.startsWith(userId + '/records/') && !path.includes('..'));
  if (!owned.length) return;
  const { error } = await media().remove(owned);
  if (error) throw error;
}
