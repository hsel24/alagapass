import '../global.css';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';

import { AuthProvider, useAuth } from '../lib/auth';
import { PetsProvider } from '../lib/pets';

function Routes() {
  const { account } = useAuth();
  if (account === undefined) {
    return (
      <View className="flex-1 items-center justify-center bg-stone-50">
        <ActivityIndicator accessibilityLabel="Restoring session" color="#0f766e" />
      </View>
    );
  }

  const stack = (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!!account}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="pet/new" options={{ presentation: 'modal' }} />
      </Stack.Protected>
      <Stack.Protected guard={!account}>
        <Stack.Screen name="(auth)/login" />
      </Stack.Protected>
    </Stack>
  );
  return account
    ? <PetsProvider key={account.userId} cache={account}>{stack}</PetsProvider>
    : stack;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Routes />
    </AuthProvider>
  );
}
