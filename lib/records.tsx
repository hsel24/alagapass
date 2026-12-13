import type { ImagePickerAsset } from 'expo-image-picker';
import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react';

import type { HealthRecord, Pet } from '../types/database';
import * as api from './api/records';
import type { PetCache, RecordSnapshot } from './cache';
import { newestFirst } from './passport';
import { usePets } from './pets';
import { syncMedia } from './recordMedia';

type State = {
  snapshot: RecordSnapshot | null;
  status: 'loading' | 'ready' | 'offline' | 'failed';
  saving: boolean;
  caching: boolean;
  warning: string;
};

const initial: State = { snapshot: null, status: 'loading', saving: false, caching: false, warning: '' };

// The editor, timeline and pass share one snapshot and one writer per pet.
export class Passport {
  private state = initial;
  private version = 0;
  private listeners = new Set<() => void>();

  constructor(readonly pet: Pet, private cache: PetCache) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  getState = () => this.state;

  private patch(change: Partial<State>) {
    this.state = { ...this.state, ...change };
    this.listeners.forEach(listener => listener());
  }

  cancel() {
    this.version++;
  }

  async refresh(offline: boolean) {
    if (this.state.saving) return;
    const version = ++this.version;
    const cached = this.state.snapshot ?? await this.cache.readRecords(this.pet.id);
    if (version !== this.version) return;
    this.patch({ snapshot: cached, status: offline ? 'offline' : 'loading', caching: false });
    if (offline) return;
    try {
      const rows = await api.fetchRecords(this.pet.id);
      if (version === this.version) this.publish(rows);
    } catch {
      if (version === this.version) this.patch({ status: 'failed' });
    }
  }

  private publish(rows: HealthRecord[], upload?: api.Upload) {
    const version = ++this.version;
    const snapshot = { records: newestFirst(rows), savedAt: new Date().toISOString() };
    this.patch({ snapshot, status: 'ready', caching: true, warning: '' });
    void this.cache.writeRecords(this.pet.id, snapshot).then(async () => {
      if (version !== this.version) return;
      await syncMedia(this.pet, rows, upload, operation => {
        if (version !== this.version) return Promise.resolve();
        return this.cache.enqueue(operation);
      });
      if (version === this.version) this.patch({ caching: false });
    }).catch(() => {
      if (version === this.version) this.patch({ caching: false, warning: 'Offline copy incomplete. Refresh before going offline.' });
    });
  }

  private async removePhoto(path: string) {
    try {
      await api.removeStickers(this.pet.owner_id, [path]);
    } catch {
      this.patch({ warning: 'An old encrypted photo could not be removed. Refresh and try again.' });
    }
  }

  private async mutate(work: (records: HealthRecord[], version: number) => Promise<void>) {
    const { snapshot, status, saving } = this.state;
    if (!snapshot || status !== 'ready' || saving) throw new Error('Refresh your passport before editing.');
    const version = this.version;
    this.patch({ saving: true });
    try {
      await work(snapshot.records, version);
    } finally {
      this.patch({ saving: false });
    }
  }

  save(input: api.RecordInput, id?: string, photo?: ImagePickerAsset | null) {
    return this.mutate(async (records, version) => {
      const old = records.find(record => record.id === id);
      if (id && !old) throw new Error('Record unavailable');
      const uploaded = photo ? await api.uploadSticker(this.pet.owner_id, photo) : undefined;
      const values = {
        ...input,
        sticker_path: uploaded?.path ?? (photo === null ? null : old?.sticker_path ?? null),
        sticker_key: uploaded?.key ?? (photo === null ? null : old?.sticker_key ?? null),
      };
      let row: HealthRecord;
      try {
        if (version !== this.version) throw new Error('Session changed');
        row = id ? await api.updateRecord(this.pet.id, id, values) : await api.createRecord(this.pet.id, values);
      } catch (error) {
        if (uploaded) await this.removePhoto(uploaded.path);
        throw error;
      }
      if (version === this.version) this.publish([row, ...records.filter(item => item.id !== row.id)], uploaded);
      if (old?.sticker_path && old.sticker_path !== row.sticker_path) await this.removePhoto(old.sticker_path);
    });
  }

  delete(id: string) {
    return this.mutate(async (records, version) => {
      const path = await api.deleteRecord(this.pet.id, id);
      if (version === this.version) this.publish(records.filter(row => row.id !== id));
      if (path) await this.removePhoto(path);
    });
  }
}

const Context = createContext<Map<string, Passport> | null>(null);

export function PassportProvider({ cache, children }: { cache: PetCache; children: ReactNode }) {
  const { snapshot, offline, status } = usePets();
  const passports = useMemo(() => new Map(snapshot?.pets.map(pet =>
    [pet.id, new Passport(pet, cache)])), [cache, snapshot]);

  useEffect(() => {
    for (const passport of passports.values()) void passport.refresh(offline);
    return () => { for (const passport of passports.values()) passport.cancel(); };
  }, [passports, offline]);

  useEffect(() => {
    if (status === 'ready' && snapshot) {
      void cache.pruneRecords([...passports.keys()]).catch(() => {
        // Sign-out also clears the entire account directory.
      });
    }
  }, [cache, passports, snapshot, status]);

  return <Context.Provider value={passports}>{children}</Context.Provider>;
}

const emptySubscribe = () => () => {};
const emptyState = () => initial;

export function usePassport(petId: string) {
  const passport = useContext(Context)?.get(petId);
  const state = useSyncExternalStore(passport?.subscribe ?? emptySubscribe, passport?.getState ?? emptyState);
  const { offline, readOnly, refresh } = usePets();
  return {
    ...state, passport, pet: passport?.pet, offline,
    readOnly: readOnly || state.status !== 'ready' || state.saving,
    retry: () => readOnly ? refresh() : passport?.refresh(offline),
  };
}
