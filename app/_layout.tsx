import '../global.css';

import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';

import { DesktopHeader } from '../components/DesktopHeader';
import { Skeleton } from '../components/ui';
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
      <View className="flex-1 items-center justify-center bg-stone-50">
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
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Routes />
    </AuthProvider>
  );
}
