import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { PetCache } from './cache';
import { emailRedirectTo, useEmailCallback } from './recovery';
import { getSupabase } from './supabase';

type Auth = ReturnType<typeof useEmailCallback> & {
  account: PetCache | null | undefined;
  notice: string | null;
  authenticate: (mode: 'signin' | 'signup', email: string, password: string) => Promise<'verify' | 'signedIn'>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<Auth | null>(null);

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('Missing AuthProvider');
  return auth;
}

async function authenticate(mode: 'signin' | 'signup', email: string, password: string) {
  const credentials = { email: email.trim(), password };
  const { auth } = getSupabase();
  const { data, error } = mode === 'signup'
    ? await auth.signUp({ ...credentials, options: { emailRedirectTo: emailRedirectTo() } })
    : await auth.signInWithPassword(credentials);
  if (error) throw error;
  return data.session ? 'signedIn' as const : 'verify' as const;
}

async function signOut() {
  const { error } = await getSupabase().auth.signOut({ scope: 'local' });
  if (error) throw error;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const links = useEmailCallback();
  const [auth] = useState(() => {
    try {
      return getSupabase().auth;
    } catch {
      return null;
    }
  });
  const [account, setAccount] = useState<PetCache | null | undefined>(auth ? undefined : null);
  const [notice, setNotice] = useState<string | null>(
    auth ? null : 'Supabase is not configured. Check the project URL and publishable key.',
  );

  useEffect(() => {
    if (!auth) return;

    let current: PetCache | null = null;
    let active = true;
    // INITIAL_SESSION is emitted after the persisted session has been restored.
    const { data } = auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const id = session?.user.id;
      if (current && current.userId !== id) {
        void current.clear().catch(() => {
          if (active) setNotice('Could not clear the offline copy. Check device storage.');
        });
        current = null;
      }
      if (id && !current) {
        current = new PetCache(id);
        setNotice(null);
      }
      setAccount(current);
    });

    const manageRefresh = (state: string) => {
      if (state === 'active') void auth.startAutoRefresh();
      else void auth.stopAutoRefresh();
    };
    manageRefresh(AppState.currentState);
    const listener = AppState.addEventListener('change', manageRefresh);
    return () => {
      active = false;
      listener.remove();
      data.subscription.unsubscribe();
      void auth.stopAutoRefresh();
    };
  }, [auth]);

  return (
    <AuthContext.Provider value={{ ...links, account, notice, authenticate, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
