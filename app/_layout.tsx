import '../global.css';

import { Nunito_900Black } from '@expo-google-fonts/nunito/900Black';
import { useFonts } from 'expo-font';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Platform, Text, View } from 'react-native';

import { Preloader } from '../components/Preloader';
import { DesktopHeader } from '../components/DesktopHeader';
import { DisplayFontReady, Skeleton } from '../components/ui';
import { AuthProvider, useAuth } from '../lib/auth';
import { PetsProvider } from '../lib/pets';
import { PassportProvider } from '../lib/records';

function Routes() {
  const { account, callback } = useAuth();
  const router = useRouter();
  const signedIn = useRef(false);
  useEffect(() => {
    if (account === undefined) return;
    if ((!account && signedIn.current) || callback) router.replace('/login');
    signedIn.current = !!account;
  }, [account, callback, router]);
  if (account === undefined) {
    return (
      <View className="flex-1 items-center justify-center bg-linen px-5">
        <Skeleton label="Restoring session" />
      </View>
    );
  }

  const stack = (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!account || !!callback}>
        <Stack.Screen name="(auth)/login" />
      </Stack.Protected>
      <Stack.Screen name="(tabs)" />
      <Stack.Protected guard={!!account}>
        <Stack.Screen name="pet/new" options={{ presentation: 'modal' }} />
        <Stack.Screen name="pet/[id]" />
        <Stack.Screen name="record/new" options={{ presentation: 'modal' }} />
      </Stack.Protected>
    </Stack>
  );
  if (!account) return stack;
  return (
    <PetsProvider key={account.userId} cache={account}>
      <PassportProvider cache={account}>
        <View className="flex-1">
          <DesktopHeader />
          {stack}
        </View>
      </PassportProvider>
    </PetsProvider>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({ Nunito_900Black });
  const [shellError, setShellError] = useState(false);
  useEffect(() => {
    if (__DEV__ || Platform.OS !== 'web') return;
    async function register() {
      if (navigator.serviceWorker.controller && !navigator.onLine) return;
      const registration = await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
      const installing = registration.installing;
      if (!registration.active && installing) {
        installing.addEventListener('statechange', () => {
          if (installing.state === 'redundant' && !registration.active) setShellError(true);
        });
      }
    }
    void register().catch(() => setShellError(true));
  }, []);

  return (
    <AuthProvider>
      <StatusBar style="dark" />
      {shellError && (
        <Text accessibilityRole="alert" className="bg-amber-100 px-4 py-2 text-center text-amber-950">
          Offline reopening is unavailable. Keep this tab open and reconnect before reloading.
        </Text>
      )}
      <DisplayFontReady.Provider value={loaded}>
        <View style={{ flex: 1 }}>
          <Routes />
          <Preloader />
        </View>
      </DisplayFontReady.Provider>
    </AuthProvider>
  );
}
