import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '../types/database';

export function createSupabaseClient(url: string | undefined, anonKey: string | undefined) {
  if (!url?.trim() || !anonKey?.trim()) {
    throw new Error(
      'Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in .env to connect to Supabase.',
    );
  }

  return createClient<Database>(url.trim(), anonKey.trim(), {
    auth: {
      storage: AsyncStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
}

let client: SupabaseClient<Database> | undefined;

// Keep the local shell usable before the developer connects a Supabase project.
export function getSupabase(): SupabaseClient<Database> {
  client ??= createSupabaseClient(
    process.env.EXPO_PUBLIC_SUPABASE_URL,
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  );
  return client;
}


export function createRecoveryClient() {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Missing Supabase configuration');
  return createClient<Database>(url, key, {
    auth: {
      storageKey: 'alagapass-recovery', persistSession: false,
      autoRefreshToken: false, detectSessionInUrl: false,
    },
  });
}
