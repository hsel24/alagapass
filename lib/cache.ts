import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Pet } from '../types/database';

export interface PetSnapshot {
  savedAt: string;
  pets: Pet[];
}

function optionalText(value: unknown) {
  return value === null || typeof value === 'string';
}

function isPet(value: unknown, owner: string): value is Pet {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return (
    row.owner_id === owner &&
    typeof row.id === 'string' && !!row.id &&
    typeof row.name === 'string' && !!row.name.trim() &&
    typeof row.species === 'string' && !!row.species.trim() &&
    typeof row.created_at === 'string' && Number.isFinite(Date.parse(row.created_at)) &&
    optionalText(row.breed) && optionalText(row.birth_date) &&
    (row.avatar_path === null ||
      (typeof row.avatar_path === 'string' && row.avatar_path.startsWith(owner + '/')))
  );
}

// A cache instance lives for one sign-in. Retiring it also blocks late network
// responses from repopulating storage after sign-out or an account switch.
export class PetCache {
  private readonly key: string;
  private retired = false;
  private pending = Promise.resolve();

  constructor(readonly userId: string) {
    this.key = '@alagapass/pets/v1/' + userId;
  }

  async read(): Promise<PetSnapshot | null> {
    try {
      const raw = await AsyncStorage.getItem(this.key);
      if (!raw || this.retired) return null;
      const data: unknown = JSON.parse(raw);
      if (!data || typeof data !== 'object') return null;
      const snapshot = data as Record<string, unknown>;
      if (
        snapshot.version !== 1 || snapshot.userId !== this.userId ||
        typeof snapshot.savedAt !== 'string' || !Number.isFinite(Date.parse(snapshot.savedAt)) ||
        !Array.isArray(snapshot.pets) || !snapshot.pets.every(pet => isPet(pet, this.userId))
      ) return null;
      return { savedAt: snapshot.savedAt, pets: snapshot.pets };
    } catch {
      return null;
    }
  }

  write(snapshot: PetSnapshot) {
    if (this.retired) return Promise.resolve();
    if (!snapshot.pets.every(pet => isPet(pet, this.userId))) {
      return Promise.reject(new Error('Invalid pet snapshot'));
    }
    const raw = JSON.stringify({ ...snapshot, version: 1, userId: this.userId });
    this.pending = this.pending.catch(() => {}).then(() => AsyncStorage.setItem(this.key, raw));
    return this.pending;
  }

  clear() {
    this.retired = true;
    return this.pending.catch(() => {}).then(() => AsyncStorage.removeItem(this.key));
  }
}
