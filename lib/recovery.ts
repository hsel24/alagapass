import { useEffect, useState } from 'react';
import { Linking, Platform } from 'react-native';

import { createRecoveryClient, getSupabase } from './supabase';

type Tokens = { access_token: string; refresh_token: string };
type Callback = Tokens | 'expired' | 'confirmed';

const nativeLogin = 'alagapass://login';

export function emailRedirectTo() {
  return Platform.OS === 'web' ? window.location.origin + '/login' : nativeLogin;
}

export async function requestEmail(action: 'reset' | 'resend', email: string) {
  const { auth } = getSupabase();
  const redirectTo = emailRedirectTo();
  const { error } = action === 'reset'
    ? await auth.resetPasswordForEmail(email, { redirectTo })
    : await auth.resend({ type: 'signup', email, options: { emailRedirectTo: redirectTo } });
  if (error) throw error;
}

// Supabase can fall back to the web Site URL. Never follow a redirect supplied in the link.
export function parseCallback(url: string, origin?: string): Callback | null {
  const [beforeHash = '', hash] = url.split('#');
  const [route, query] = beforeHash.split('?');
  if (origin ? route !== origin + '/' && route !== origin + '/login' : route !== nativeLogin) return null;

  const params = new URLSearchParams(query);
  new URLSearchParams(hash).forEach((value, key) => params.append(key, value));
  if (['error', 'error_code', 'error_description'].some(key => params.has(key))) return 'expired';
  if (['type', 'access_token', 'refresh_token'].some(key => params.getAll(key).length > 1)) return 'expired';

  const type = params.get('type');
  const access_token = params.get('access_token')?.trim();
  const refresh_token = params.get('refresh_token')?.trim();
  if (type === 'signup' && access_token) return 'confirmed';
  if (type === 'recovery' && access_token && refresh_token) return { access_token, refresh_token };
  if (type === 'signup' || type === 'recovery' || params.has('access_token') || params.has('refresh_token')) {
    return 'expired';
  }
  return null;
}

export function useEmailCallback() {
  const [callback, setCallback] = useState<Callback | null>(null);
  useEffect(() => {
    if (Platform.OS === 'web') {
      function receive() {
        const { href, origin, pathname, search, hash } = window.location;
        const result = parseCallback(href, origin);
        if (result || /[?#&](access_token|refresh_token)=/.test(search + hash)) {
          window.history.replaceState(window.history.state, '', result ? '/login' : pathname);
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
