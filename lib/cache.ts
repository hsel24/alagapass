import AsyncStorage from '@react-native-async-storage/async-storage';

import { expenseCategories, type HealthRecord, type Pet, type PetOuting, type WellnessEntry } from '../types/database';
import { forget, seal, unseal } from './outingVault';
import { isOuting } from './outings';
import { presets, validDay } from './passport';
import { directoryPlace, type PlaceSnapshot } from './radar';
import { clearMedia } from './recordMedia';

export type OutingSnapshot = { savedAt: string; outing: PetOuting };
export type WellnessSnapshot = { savedAt: string; entries: WellnessEntry[] };

function validUnits(value: unknown) {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 2147483647;
}

function isSavedEntry(value: unknown, petId: string): value is WellnessEntry {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  if (row.pet_id !== petId || typeof row.id !== 'string' || !row.id ||
      typeof row.created_at !== 'string' || !Number.isFinite(Date.parse(row.created_at)) ||
      typeof row.logged_on !== 'string' || !validDay(row.logged_on) || row.note !== null) return false;
  if (row.kind === 'weight') return validUnits(row.weight_g) && row.amount_centavos === null && row.category === null;
  return row.kind === 'expense' && row.weight_g === null && validUnits(row.amount_centavos) &&
    expenseCategories.some(category => row.category === category);
}

export type RecordSnapshot = { savedAt: string; records: HealthRecord[] };

function isRecord(value: unknown, userId: string, petId: string): value is HealthRecord {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return row.pet_id === petId && typeof row.id === 'string' && !!row.id &&
    typeof row.category === 'string' && Object.hasOwn(presets, row.category) &&
    typeof row.label === 'string' && !!row.label.trim() &&
    (!(row.category === 'incident' || row.category === 'visit') ||
      (presets[row.category].includes(row.label) && row.sticker_path === null)) &&
    typeof row.administered_on === 'string' && validDay(row.administered_on) &&
    (row.next_due_on === null || (typeof row.next_due_on === 'string' &&
      validDay(row.next_due_on) && row.next_due_on >= row.administered_on)) &&
    typeof row.created_at === 'string' && Number.isFinite(Date.parse(row.created_at)) &&
    (row.sticker_path === null || (typeof row.sticker_path === 'string' &&
      row.sticker_path.startsWith(userId + '/records/') && /\/records\/[\da-f-]{36}\.enc$/.test(row.sticker_path))) &&
    row.notes === null && row.sticker_key === null && row.clinic === null && row.vet === null;
}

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
    return this.enqueue(() => AsyncStorage.setItem(this.key, raw));
  }

  enqueue(operation: () => Promise<void>) {
    if (this.retired) return Promise.resolve();
    this.pending = this.pending.catch(() => {}).then(operation);
    return this.pending;
  }

  private get placesKey() {
    return '@alagapass/places/v1/' + this.userId;
  }

  async readPlaces(): Promise<PlaceSnapshot | null> {
    try {
      const raw = await AsyncStorage.getItem(this.placesKey);
      if (!raw || this.retired) return null;
      const data: unknown = JSON.parse(raw);
      if (!data || typeof data !== 'object') return null;
      const snapshot = data as Record<string, unknown>;
      if (snapshot.userId !== this.userId || snapshot.version !== 1 ||
        typeof snapshot.savedAt !== 'string' || !Number.isFinite(Date.parse(snapshot.savedAt)) ||
        !Array.isArray(snapshot.places)) return null;
      return { savedAt: snapshot.savedAt, places: snapshot.places.map(directoryPlace) };
    } catch {
      return null;
    }
  }

  writePlaces(snapshot: PlaceSnapshot) {
    // Discard the RPC's distances and proximity ranking along with any extra fields.
    const places = snapshot.places.map(directoryPlace).sort((a, b) => a.id.localeCompare(b.id));
    const raw = JSON.stringify({ version: 1, userId: this.userId, savedAt: snapshot.savedAt, places });
    return this.enqueue(() => AsyncStorage.setItem(this.placesKey, raw));
  }

  private get outingPrefix() {
    return '@alagapass/outings/v1/' + this.userId + '/';
  }

  private outingKey(petId: string) {
    return 'alagapass.outings.v1.' + this.userId + '.' + petId;
  }

  async readOuting(petId: string): Promise<OutingSnapshot | null> {
    try {
      const raw = await AsyncStorage.getItem(this.outingPrefix + petId);
      if (this.retired || !raw) return null;
      const value: unknown = JSON.parse(await unseal(this.outingKey(petId), raw));
      if (this.retired || !value || typeof value !== 'object') return null;
      const data = value as Record<string, unknown>;
      if (data.version !== 1 || data.userId !== this.userId || !isOuting(data.outing, petId) ||
          typeof data.savedAt !== 'string' || !Number.isFinite(Date.parse(data.savedAt))) return null;
      return { savedAt: data.savedAt, outing: data.outing };
    } catch {
      return null;
    }
  }

  writeOuting(petId: string, snapshot: OutingSnapshot) {
    if (!isOuting(snapshot.outing, petId)) return Promise.reject(new Error('Invalid outing'));
    const json = JSON.stringify({ ...snapshot, version: 1, userId: this.userId });
    return this.enqueue(async () => {
      const encrypted = await seal(this.outingKey(petId), json);
      await AsyncStorage.setItem(this.outingPrefix + petId, encrypted);
    });
  }

  private get wellnessPrefix() {
    return '@alagapass/wellness/v1/' + this.userId + '/';
  }

  async readWellness(petId: string): Promise<WellnessSnapshot | null> {
    try {
      const raw = await AsyncStorage.getItem(this.wellnessPrefix + petId);
      if (this.retired || !raw) return null;
      const data: unknown = JSON.parse(raw);
      if (!data || typeof data !== 'object') return null;
      const value = data as Record<string, unknown>;
      if (value.version !== 1 || value.userId !== this.userId || value.petId !== petId ||
        typeof value.savedAt !== 'string' || !Number.isFinite(Date.parse(value.savedAt)) ||
        !Array.isArray(value.entries) || !value.entries.every(row => isSavedEntry(row, petId))) return null;
      return { savedAt: value.savedAt, entries: value.entries };
    } catch {
      return null;
    }
  }

  writeWellness(petId: string, snapshot: WellnessSnapshot) {
    // Only non-text measurements and predefined categories belong in the offline log.
    const entries = snapshot.entries.map(({ id, pet_id, kind, logged_on, created_at, weight_g, category, amount_centavos }) =>
      ({ id, pet_id, kind, logged_on, created_at, weight_g, category, amount_centavos, note: null }));
    if (!entries.every(row => isSavedEntry(row, petId))) return Promise.reject(new Error('Invalid wellness snapshot'));
    const raw = JSON.stringify({ version: 1, userId: this.userId, petId, savedAt: snapshot.savedAt, entries });
    return this.enqueue(() => AsyncStorage.setItem(this.wellnessPrefix + petId, raw));
  }

  private get recordPrefix() {
    return '@alagapass/records/v1/' + this.userId + '/';
  }

  async readRecords(petId: string): Promise<RecordSnapshot | null> {
    try {
      const raw = await AsyncStorage.getItem(this.recordPrefix + petId);
      if (!raw || this.retired) return null;
      const snapshot: unknown = JSON.parse(raw);
      if (!snapshot || typeof snapshot !== 'object') return null;
      const data = snapshot as Record<string, unknown>;
      if (data.version !== 1 || data.userId !== this.userId || data.petId !== petId ||
        typeof data.savedAt !== 'string' || !Number.isFinite(Date.parse(data.savedAt)) ||
        !Array.isArray(data.records) || !data.records.every(row => isRecord(row, this.userId, petId))) return null;
      return { savedAt: data.savedAt, records: data.records };
    } catch {
      return null;
    }
  }

  writeRecords(petId: string, snapshot: RecordSnapshot) {
    const records = snapshot.records.map(({ id, pet_id, category, label, administered_on,
      next_due_on, created_at, sticker_path }) => ({
      id, pet_id, category, label, administered_on, next_due_on, created_at, sticker_path,
      clinic: null, vet: null, notes: null, sticker_key: null,
    }));
    if (!records.every(row => isRecord(row, this.userId, petId))) {
      return Promise.reject(new Error('Invalid record snapshot'));
    }
    const raw = JSON.stringify({ version: 1, userId: this.userId, petId, savedAt: snapshot.savedAt, records });
    return this.enqueue(() => AsyncStorage.setItem(this.recordPrefix + petId, raw));
  }

  pruneRecords(petIds: string[]) {
    return this.enqueue(async () => {
      for (const key of await AsyncStorage.getAllKeys()) {
        const prefix = [this.recordPrefix, this.wellnessPrefix, this.outingPrefix].find(value => key.startsWith(value));
        if (!prefix) continue;
        const id = key.slice(prefix.length);
        if (!petIds.includes(id)) {
          await AsyncStorage.removeItem(key);
          if (prefix === this.outingPrefix) await forget(this.outingKey(id));
          if (prefix === this.recordPrefix) await clearMedia(this.userId, id);
        }
      }
    });
  }

  clear() {
    this.retired = true;
    return this.pending.catch(() => {}).then(async () => {
      await AsyncStorage.removeItem(this.key);
      await AsyncStorage.removeItem(this.placesKey);
      const keys = (await AsyncStorage.getAllKeys()).filter(key =>
        key.startsWith(this.recordPrefix) || key.startsWith(this.wellnessPrefix) || key.startsWith(this.outingPrefix));
      if (keys.length) await AsyncStorage.multiRemove(keys);
      await Promise.all([
        clearMedia(this.userId),
        ...keys.filter(key => key.startsWith(this.outingPrefix))
          .map(key => forget(this.outingKey(key.slice(this.outingPrefix.length)))),
      ]);
    });
  }
}
