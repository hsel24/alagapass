import { randomUUID } from 'expo-crypto';
import { File } from 'expo-file-system';
import type { ImagePickerAsset } from 'expo-image-picker';

import type { Pet } from '../../types/database';
import { getSupabase } from '../supabase';
import { fetchRecords } from './records';

export type PetInput = Pick<Pet, 'name' | 'species' | 'breed' | 'birth_date' | 'avatar_path'>;
const columns = 'id,owner_id,name,species,breed,birth_date,avatar_path,created_at';
const media = () => getSupabase().storage.from('pet-media');

export async function fetchPets(userId: string): Promise<Pet[]> {
  const { data, error } = await getSupabase().from('pets').select(columns)
    .eq('owner_id', userId).order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function createPet(userId: string, values: PetInput): Promise<Pet> {
  const { data, error } = await getSupabase().from('pets')
    .insert({ ...values, owner_id: userId }).select(columns).single();
  if (error) throw error;
  return data;
}

export async function updatePet(userId: string, id: string, values: PetInput): Promise<Pet> {
  const { data, error } = await getSupabase().from('pets').update(values)
    .eq('owner_id', userId).eq('id', id).select(columns).single();
  if (error) throw error;
  return data;
}

export async function deletePet(userId: string, id: string) {
  // The foreign key cascades the rows, so collect storage paths before deletion.
  const records = await fetchRecords(id);
  const { error } = await getSupabase().from('pets').delete()
    .eq('owner_id', userId).eq('id', id).select('id').single();
  if (error) throw error;
  return records.flatMap(row => row.sticker_path ? [row.sticker_path] : []);
}

export function avatarUrl(path: string) {
  return media().getPublicUrl(path).data.publicUrl;
}

export async function uploadAvatar(userId: string, asset: ImagePickerAsset) {
  const file = asset.file ?? new File(asset.uri);
  const type = asset.mimeType || file.type;
  const extension = type === 'image/jpeg' ? 'jpg' : type === 'image/png' ? 'png'
    : type === 'image/webp' ? 'webp' : null;
  if (!extension || file.size > 5 * 1024 * 1024 || !file.size) {
    throw new Error('Choose a JPG, PNG or WebP image up to 5 MB.');
  }
  const path = `${userId}/pets/${randomUUID()}.${extension}`;
  const { error } = await media().upload(path, await file.arrayBuffer(), {
    contentType: type, upsert: false,
  });
  if (error) throw error;
  return path;
}

export async function removeAvatar(userId: string, path: string) {
  if (!path.startsWith(userId + '/pets/')) return;
  const { error } = await media().remove([path]);
  if (error) throw error;
}
