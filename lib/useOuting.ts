import { useCallback, useEffect, useRef, useState } from 'react';

import type { Checklist, EmergencyDetails, PetOuting } from '../types/database';
import { fetchOuting, saveOuting } from './api/outings';
import type { OutingSnapshot, PetCache } from './cache';
import { usePets } from './pets';

// Mounted with a key containing both the account and pet ID.
export function useOuting(cache: PetCache, petId: string) {
  const { offline, readOnly, refresh } = usePets();
  const [snapshot, setSnapshot] = useState<OutingSnapshot | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [warning, setWarning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const mounted = useRef(false);
  const writing = useRef(false);

  const publish = useCallback((outing: PetOuting) => {
    const next = { savedAt: new Date().toISOString(), outing };
    setSnapshot(next);
    setStatus('ready');
    setWarning(false);
    void cache.writeOuting(petId, next).catch(() => setWarning(true));
  }, [cache, petId]);

  useEffect(() => {
    mounted.current = true;
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      const saved = await cache.readOuting(petId);
      if (signal.aborted || writing.current) return;
      if (saved) setSnapshot(current => current ?? saved);
      if (offline) {
        setStatus('failed');
        return;
      }
      setStatus('loading');
      try {
        const result = await fetchOuting(petId, signal);
        if (!signal.aborted && !writing.current) publish(result);
      } catch {
        if (!signal.aborted && !writing.current) setStatus('failed');
      }
    }
    void load();
    return () => {
      mounted.current = false;
      controller.abort();
    };
  }, [cache, petId, publish, offline, attempt]);

  const locked = readOnly || offline || status !== 'ready' || saving;
  async function save(changes: Checklist | EmergencyDetails) {
    if (locked || !mounted.current || writing.current || !snapshot) return false;
    writing.current = true;
    setSaving(true);
    try {
      const result = await saveOuting(snapshot.outing, changes);
      if (mounted.current) publish(result);
      return true;
    } catch {
      setStatus('failed');
      return false;
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }

  function retry() {
    if (readOnly) void refresh();
    setAttempt(count => count + 1);
  }

  return { snapshot, status, offline, warning, retry, locked, saving, save };
}
