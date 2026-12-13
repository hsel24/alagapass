import { Buffer } from 'node:buffer';

import { checkWebEnv } from '../scripts/check-web-env.cjs';

const env = {
  EXPO_PUBLIC_SUPABASE_URL: 'https://project.example.com',
  EXPO_PUBLIC_SUPABASE_ANON_KEY: 'sb_publishable_example',
};
const jwt = (role: string) => 'header.' + Buffer.from(JSON.stringify({ role })).toString('base64url') + '.signature';

it('allows only the public Supabase configuration', () => {
  expect(() => checkWebEnv(env)).not.toThrow();
  expect(() => checkWebEnv({ ...env, EXPO_PUBLIC_SUPABASE_ANON_KEY: jwt('anon') })).not.toThrow();
  expect(() => checkWebEnv({ ...env, EXPO_PUBLIC_EXTRA: 'unexpected' })).toThrow();
  expect(() => checkWebEnv({ ...env, EXPO_PUBLIC_SUPABASE_URL: 'https://user:pass@project.example.com' })).toThrow();
});

it.each(['', 'sb_secret_example', jwt('service_role')])('blocks private or missing keys', key => {
  expect(() => checkWebEnv({ ...env, EXPO_PUBLIC_SUPABASE_ANON_KEY: key })).toThrow(/publishable/);
});
