import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

import { createSupabaseClient } from '../lib/supabase';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@supabase/supabase-js', () => ({ createClient: jest.fn(() => ({})) }));

it('rejects missing configuration before opening a connection', () => {
  expect(() => createSupabaseClient(undefined, 'test-key')).toThrow('EXPO_PUBLIC_SUPABASE_URL');
  expect(() => createSupabaseClient('https://example.supabase.co', ' ')).toThrow(
    'EXPO_PUBLIC_SUPABASE_ANON_KEY',
  );
});

it('configures persistent native sessions', () => {
  createSupabaseClient('https://example.supabase.co', 'test-anon-key');
  expect(createClient).toHaveBeenCalledWith('https://example.supabase.co', 'test-anon-key', {
    auth: {
      storage: AsyncStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
});
