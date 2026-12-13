import { createStore, del, get, set } from 'idb-keyval';

let store: ReturnType<typeof createStore> | undefined;
const keys = () => store ??= createStore('alagapass-outings-v1', 'keys');

export async function seal(id: string, json: string) {
  let key = await get<CryptoKey>(id, keys());
  if (!key) {
    key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    await set(id, key, keys());
  }
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(json));
  return btoa(String.fromCharCode(...iv, ...new Uint8Array(encrypted)));
}

export async function unseal(id: string, raw: string) {
  const key = await get<CryptoKey>(id, keys());
  if (!key) throw new Error('Missing key');
  const bytes = Uint8Array.from(atob(raw), c => c.charCodeAt(0));
  const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, key, bytes.slice(12));
  return new TextDecoder().decode(data);
}

export const forget = (id: string) => del(id, keys());
