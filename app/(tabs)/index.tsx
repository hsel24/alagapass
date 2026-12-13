import { useRouter } from 'expo-router';
import LogOut from 'lucide-react-native/icons/log-out';
import PawPrint from 'lucide-react-native/icons/paw-print';
import Plus from 'lucide-react-native/icons/plus';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import WifiOff from 'lucide-react-native/icons/wifi-off';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Alert } from '../../lib/alert';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PetCard } from '../../components/PetCard';
import { Brand, Button, Skeleton, useCardGrid } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { usePets } from '../../lib/pets';

export default function MyPetsScreen() {
  const router = useRouter();
  const { signOut } = useAuth();
  const { snapshot, status, offline, readOnly, saving, refresh, warning } = usePets();
  const savedAt = snapshot ? new Date(snapshot.savedAt).toLocaleString('en-PH', {
    timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short',
  }) : '';
  const loading = status === 'loading' && !offline;
  const stale = offline || status === 'failed';

  function confirmSignOut() {
    Alert.alert('Sign out?', 'This removes your offline profiles, passports and photos from this device.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out', style: 'destructive', onPress: () => {
          void signOut().catch(() => Alert.alert('Sign-out could not be confirmed', 'Check your connection and try again.'));
        },
      },
    ]);
  }

  const { cellStyle, ...grid } = useCardGrid((snapshot?.pets.length ?? 0) > 1);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: '#fafaf9' }}>
      <FlatList key={grid.numColumns} {...grid}
        data={snapshot?.pets ?? []} keyExtractor={pet => pet.id}
        refreshing={loading && !!snapshot} onRefresh={refresh}
        ListHeaderComponent={
          <View className="mb-5 gap-5">
            <View className="flex-row items-center justify-between">
              <Brand />
              <Pressable accessibilityRole="button" accessibilityLabel="Sign out" onPress={confirmSignOut}
                disabled={saving} className="rounded-full p-3 active:bg-stone-200">
                <LogOut color="#475569" size={21} />
              </Pressable>
            </View>
            <View className="mt-3 flex-row flex-wrap items-center justify-between gap-2">
              <Text accessibilityRole="header" className="text-3xl font-bold tracking-tight text-teal-950">My Pets</Text>
              <Button label="Add pet" icon={<Plus size={18} color="white" />}
                disabled={readOnly || saving} onPress={() => router.push('/pet/new')} />
            </View>
            {stale ? (
              <View className="flex-row items-center gap-3 rounded-2xl bg-amber-100 p-4">
                <WifiOff size={20} color="#92400e" />
                <View className="flex-1 gap-1">
                  <Text className="font-bold text-amber-950">{offline ? 'Offline' : 'Unable to refresh'} · Read only</Text>
                  <Text className="text-sm text-amber-900">
                    {snapshot ? 'Last synced ' + savedAt : 'Connect to load your pets for the first time.'}
                  </Text>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Retry refresh" onPress={refresh} hitSlop={12}>
                  <RefreshCw size={19} color="#92400e" />
                </Pressable>
              </View>
            ) : snapshot && (
              <Text className="text-sm text-slate-600">{loading ? 'Refreshing · Saved ' : 'Last synced '}{savedAt}</Text>
            )}
            {!!warning && <Text accessibilityRole="alert" className="text-amber-900">{warning}</Text>}
          </View>
        }
        ListEmptyComponent={loading ? <Skeleton label="Loading pets" /> : snapshot ? (
          <View className="items-center gap-3 rounded-3xl border border-stone-200 bg-white px-6 py-12">
            <View className="mb-2 rounded-full bg-amber-100 p-5">
              <PawPrint color="#92400e" size={34} />
            </View>
            <Text className="text-xl font-bold text-teal-950">No pets yet</Text>
            <Text className="text-center leading-6 text-slate-600">
              {stale ? 'Reconnect to add a pet.' : 'Tap Add pet to create your first profile.'}
            </Text>
          </View>
        ) : null}
        renderItem={({ item }) => (
          <View style={cellStyle}>
            <PetCard pet={item} onOpen={() => router.push({ pathname: '/pet/[id]', params: { id: item.id } })}
              onEdit={readOnly || saving ? undefined : () =>
                router.push({ pathname: '/pet/new', params: { id: item.id } })} />
          </View>
        )}
      />
    </SafeAreaView>
  );
}
