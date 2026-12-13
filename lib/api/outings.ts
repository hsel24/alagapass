import type { Checklist, EmergencyDetails, PetOuting } from '../../types/database';
import { emptyOuting, isOuting } from '../outings';
import { getSupabase } from '../supabase';

export async function fetchOuting(petId: string, signal: AbortSignal) {
  const { data, error } = await getSupabase().from('pet_outings')
    .select('*').eq('pet_id', petId).abortSignal(signal).maybeSingle();
  if (error) throw error;
  if (!data) return emptyOuting(petId);
  if (!isOuting(data, petId)) throw new Error('Invalid outing');
  return data;
}

// Only change the active section. A stale tab cannot overwrite newer edits.
export async function saveOuting(current: PetOuting, changes: Checklist | EmergencyDetails) {
  const table = getSupabase().from('pet_outings');
  const { pet_id, revision } = current;
  const query = revision === 0
    ? table.insert({ pet_id, ...changes })
    : table.update({ ...changes, revision: revision + 1 }).eq('pet_id', pet_id).eq('revision', revision);
  const { data, error } = await query.select().single();
  if (error) throw error;
  if (!isOuting(data, pet_id)) throw new Error('Invalid outing');
  return data;
}
