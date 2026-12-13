import type { ImagePickerAsset } from 'expo-image-picker';
import { useNetworkState } from 'expo-network';
import {
  createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode,
} from 'react';

import type { Pet } from '../types/database';
import * as api from './api/pets';
import { removeStickers } from './api/records';
import type { PetCache, PetSnapshot } from './cache';

function usePetList(cache: PetCache) {
  const { isConnected, isInternetReachable } = useNetworkState();
  const offline = isConnected === false || isInternetReachable === false;
  const [snapshot, setSnapshot] = useState<PetSnapshot | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [warning, setWarning] = useState('');
  const [saving, setSaving] = useState(false);
  const revision = useRef(0);
  const writing = useRef(false);
  const userId = cache.userId;

  const publish = useCallback((pets: Pet[]) => {
    const next = { pets, savedAt: new Date().toISOString() };
    setSnapshot(next);
    setStatus('ready');
    setWarning('');
    void cache.write(next).catch(() => {
      setWarning('Could not save the offline copy. Check device storage.');
    });
  }, [cache]);

  const refresh = useCallback(() => {
    if (writing.current) return;
    const request = ++revision.current;
    return cache.read().then(async saved => {
      if (request !== revision.current) return;
      if (saved) setSnapshot(current => current ?? saved);
      if (offline) {
        setStatus('failed');
        return;
      }
      setStatus('loading');
      try {
        const rows = await api.fetchPets(userId);
        if (request === revision.current) publish(rows);
      } catch {
        if (request === revision.current) setStatus('failed');
      }
    });
  }, [cache, offline, publish, userId]);

  useEffect(() => {
    const cancel = () => { revision.current += 1; };
    void refresh();
    return cancel;
  }, [refresh]);

  const readOnly = offline || status !== 'ready';

  function cleanup(path: string) {
    void api.removeAvatar(userId, path).catch(() => {
      setWarning('An old photo could not be removed from public storage.');
    });
  }

  async function mutate(work: (pets: Pet[]) => Promise<Pet[]>) {
    if (writing.current || readOnly || !snapshot) {
      throw new Error('Reconnect and refresh your pets before making changes.');
    }
    writing.current = true;
    setSaving(true);
    revision.current++;
    try {
      publish(await work(snapshot.pets));
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }

  function savePet(existing: Pet | undefined, values: api.PetInput, photo?: ImagePickerAsset) {
    return mutate(async pets => {
      const uploaded = photo ? await api.uploadAvatar(userId, photo) : null;
      const input = { ...values, avatar_path: uploaded ?? values.avatar_path };
      let pet: Pet;
      try {
        pet = existing
          ? await api.updatePet(userId, existing.id, input)
          : await api.createPet(userId, input);
      } catch (error) {
        if (uploaded) cleanup(uploaded);
        throw error;
      }
      if (existing?.avatar_path && existing.avatar_path !== pet.avatar_path) {
        cleanup(existing.avatar_path);
      }
      return existing ? pets.map(row => row.id === pet.id ? pet : row) : [pet, ...pets];
    });
  }

  function deletePet(pet: Pet) {
    return mutate(async pets => {
      const stickers = await api.deletePet(userId, pet.id);
      if (stickers.length) {
        void removeStickers(userId, stickers).catch(() => {
          setWarning('Some encrypted stickers could not be removed from storage.');
        });
      }
      if (pet.avatar_path) cleanup(pet.avatar_path);
      return pets.filter(row => row.id !== pet.id);
    });
  }

  return { snapshot, status, warning, offline, readOnly, saving, refresh, savePet, deletePet };
}

const PetsContext = createContext<ReturnType<typeof usePetList> | null>(null);

export function PetsProvider({ cache, children }: { cache: PetCache; children: ReactNode }) {
  const list = usePetList(cache);
  return <PetsContext.Provider value={list}>{children}</PetsContext.Provider>;
}

export function usePets() {
  const pets = useContext(PetsContext);
  if (!pets) throw new Error('Missing PetsProvider');
  return pets;
}
