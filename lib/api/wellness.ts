import type { WellnessEntry, WellnessInput } from '../../types/database';
import { getSupabase } from '../supabase';

export async function fetchWellness(petId: string, signal: AbortSignal): Promise<WellnessEntry[]> {
  const entries: WellnessEntry[] = [];
  const size = 250;
  for (;;) {
    const { data, error } = await getSupabase().from('pet_wellness').select('*')
      .eq('pet_id', petId)
      .order('logged_on', { ascending: false }).order('created_at', { ascending: false })
      .order('id', { ascending: false }).range(entries.length, entries.length + size - 1)
      .abortSignal(signal);
    if (error) throw error;
    if (data.some(row => row.pet_id !== petId)) throw new Error('Mismatched wellness history');
    entries.push(...data);
    if (data.length < size) return entries;
  }
}

export async function addWellness(petId: string, input: WellnessInput): Promise<WellnessEntry> {
  const { data, error } = await getSupabase().from('pet_wellness')
    .insert({ ...input, pet_id: petId }).select().single();
  if (error) throw error;
  if (data.pet_id !== petId) throw new Error('Mismatched wellness entry');
  return data;
}

export async function removeWellness(petId: string, id: string) {
  const { error } = await getSupabase().from('pet_wellness').delete()
    .eq('pet_id', petId).eq('id', id).select('id').single();
  if (error) throw error;
}
