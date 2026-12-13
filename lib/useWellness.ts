import { useCallback, useEffect, useRef, useState } from 'react';

import type { WellnessEntry, WellnessInput } from '../types/database';
import * as api from './api/wellness';
import type { PetCache, WellnessSnapshot } from './cache';
import { usePets } from './pets';

// The private tracker is mounted per account and pet, independently of Quick-Pass.
export function useWellness(cache: PetCache, petId: string) {
  const { offline, readOnly: petsReadOnly, refresh } = usePets();
  const [snapshot, setSnapshot] = useState<WellnessSnapshot | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [warning, setWarning] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const writing = useRef(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const publish = useCallback((entries: WellnessEntry[]) => {
    const next = { entries, savedAt: new Date().toISOString() };
    setSnapshot(next);
    setStatus('ready');
    setWarning(false);
    void cache.writeWellness(petId, next).catch(() => setWarning(true));
  }, [cache, petId]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      const saved = await cache.readWellness(petId);
      if (signal.aborted || writing.current) return;
      if (saved) setSnapshot(current => current ?? saved);
      if (offline) {
        setStatus('failed');
        return;
      }
      setStatus('loading');
      try {
        const entries = await api.fetchWellness(petId, signal);
        if (!signal.aborted && !writing.current) publish(entries);
      } catch {
        if (!signal.aborted && !writing.current) setStatus('failed');
      }
    }
    void load();
    return () => controller.abort();
  }, [cache, petId, offline, attempt, publish]);

  const readOnly = petsReadOnly || offline || status !== 'ready';
  async function mutate(work: (entries: WellnessEntry[]) => Promise<WellnessEntry[]>) {
    if (!mounted.current || readOnly || writing.current || !snapshot) throw new Error('Read only');
    writing.current = true;
    setSaving(true);
    try {
      const entries = await work(snapshot.entries);
      if (mounted.current) publish(entries);
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }

  return {
    snapshot, status, warning, offline, readOnly, saving,
    retry() {
      if (petsReadOnly) void refresh();
      setAttempt(count => count + 1);
    },
    add: (input: WellnessInput) => mutate(async entries => [await api.addWellness(petId, input), ...entries]),
    remove: (id: string) => mutate(async entries => {
      await api.removeWellness(petId, id);
      return entries.filter(row => row.id !== id);
    }),
  };
}
