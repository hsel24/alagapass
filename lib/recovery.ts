import { useEffect, useState } from 'react';
import { Linking, Platform } from 'react-native';

import { createRecoveryClient, getSupabase } from './supabase';

type Tokens = { access_token: string; refresh_token: string };
type Callback = Tokens | 'expired' | 'confirmed';

export async function requestEmail(action: 'reset' | 'resend', email: string) {
  const { auth } = getSupabase();
  const redirectTo = Platform.OS === 'web' ? window.location.origin + '/login' : 'alagapass://login';
  const { error } = action === 'reset'
    ? await auth.resetPasswordForEmail(email, { redirectTo })
    : await auth.resend({ type: 'signup', email, options: { emailRedirectTo: redirectTo } });
  if (error) throw error;
}

// Only accept implicit-flow callbacks from our login route. Keep credentials out of route params.
export function parseCallback(url: string, origin?: string): Callback | null {
  const [route, hash] = url.split('#');
  if (!hash || route !== (origin ? origin + '/login' : 'alagapass://login')) return null;
  const params = new URLSearchParams(hash);
  if (params.has('error')) return 'expired';
  const access_token = params.get('access_token');
  const refresh_token = params.get('refresh_token');
  if (params.get('type') === 'signup' && access_token) return 'confirmed';
  if (params.get('type') !== 'recovery') return null;
  return access_token && refresh_token ? { access_token, refresh_token } : 'expired';
}

export function useEmailCallback() {
  const [callback, setCallback] = useState<Callback | null>(null);
  useEffect(() => {
    if (Platform.OS === 'web') {
      function receive() {
        const { href, origin, pathname, hash } = window.location;
        const result = parseCallback(href, origin);
        if (result || hash.includes('access_token=')) {
          window.history.replaceState(window.history.state, '', pathname);
        }
        if (result) setCallback(result);
      }
      receive();
      window.addEventListener('hashchange', receive);
      return () => window.removeEventListener('hashchange', receive);
    }
    let active = true;
    function receiveNative(url: string | null) {
      const result = url && parseCallback(url);
      if (active && result) setCallback(result);
    }
    void Linking.getInitialURL().then(receiveNative).catch(() => {});
    const listener = Linking.addEventListener('url', event => receiveNative(event.url));
    return () => { active = false; listener.remove(); };
  }, []);
  return { callback, dismiss: () => setCallback(null) };
}

export async function changePassword(tokens: Tokens, password: string) {
  // A reset link must never replace the device's signed-in owner or unlock their cache.
  const { auth } = createRecoveryClient();
  const { error } = await auth.setSession(tokens);
  if (error) throw error;
  const updated = await auth.updateUser({ password });
  if (updated.error) throw updated.error;
}
