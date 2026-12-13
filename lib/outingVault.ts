import { AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

export async function seal(id: string, json: string) {
  const existing = await SecureStore.getItemAsync(id);
  const key = existing ? await AESEncryptionKey.import(existing, 'hex') : await AESEncryptionKey.generate();
  const sealed = await aesEncryptAsync(new TextEncoder().encode(json), key);
  if (!existing) await SecureStore.setItemAsync(id, await key.encoded('hex'));
  return sealed.combined('base64');
}

export async function unseal(id: string, raw: string) {
  const saved = await SecureStore.getItemAsync(id);
  if (!saved) throw new Error('Missing key');
  const key = await AESEncryptionKey.import(saved, 'hex');
  const bytes = await aesDecryptAsync(AESSealedData.fromCombined(raw), key);
  return new TextDecoder().decode(bytes);
}

export const forget = (id: string) => SecureStore.deleteItemAsync(id);
