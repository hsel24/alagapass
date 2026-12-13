import { useRouter } from 'expo-router';
import MapPinned from 'lucide-react-native/icons/map-pinned';
import PawPrint from 'lucide-react-native/icons/paw-print';
import Plus from 'lucide-react-native/icons/plus';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import WifiOff from 'lucide-react-native/icons/wifi-off';
import { FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SignOut } from '../../components/DesktopHeader';
import { PetCard } from '../../components/PetCard';
import { PetIllustration } from '../../components/Welcome';
import { Brand, Button, Skeleton, cardShadow, useCardGrid, useDesktopWeb } from '../../components/ui';
import { usePets } from '../../lib/pets';

export default function MyPetsScreen() {
  const router = useRouter();
  const desktop = useDesktopWeb();
  const { snapshot, status, offline, readOnly, saving, refresh, warning } = usePets();
  const savedAt = snapshot ? new Date(snapshot.savedAt).toLocaleString('en-PH', {
    timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short',
  }) : '';
  const loading = status === 'loading' && !offline;
  const stale = offline || status === 'failed';

  const welcome = desktop && snapshot?.pets.length === 0;
  const single = desktop && snapshot?.pets.length === 1;
  const { cellStyle, ...grid } = useCardGrid((snapshot?.pets.length ?? 0) > 1);

  const addPet = (
    <Button label="Add pet" icon={<Plus size={18} color="white" />}
      disabled={readOnly || saving} onPress={() => router.push('/pet/new')} />
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: '#fafaf9' }}>
      <FlatList className="ap-canvas" key={grid.numColumns} {...grid}
        data={snapshot?.pets ?? []} keyExtractor={pet => pet.id}
        refreshing={loading && !!snapshot} onRefresh={refresh}
        ListHeaderComponent={
          <View className="ap-reveal mb-5 gap-4">
            {!desktop && (
              <View className="flex-row items-center justify-between">
                <Brand />
                <SignOut />
              </View>
            )}
            <View className="flex-row flex-wrap items-center justify-between gap-2">
              <Text accessibilityRole="header" className="text-3xl font-extrabold tracking-tight text-teal-950 lg:text-4xl">My Pets</Text>
              {!welcome && addPet}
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
        ListEmptyComponent={loading ? <Skeleton label="Loading pets" /> : welcome ? (
          <View className="flex-row items-center justify-around gap-8 rounded-3xl border border-amber-100 bg-cream p-10" style={cardShadow}>
            <View className="max-w-md flex-1 items-start gap-4">
              <Text accessibilityRole="header" className="text-3xl font-extrabold tracking-tight text-teal-950">Meet your pet’s new passport</Text>
              <Text className="text-lg leading-7 text-slate-600">
                {stale ? 'Reconnect to add a pet.' : 'Start with a name and species. Then add vaccine dates and photos from your clinic booklet.'}
              </Text>
              {addPet}
            </View>
            <View style={{ width: '42%' }}><PetIllustration /></View>
          </View>
        ) : snapshot ? (
          <View style={cardShadow} className="w-full max-w-xl items-center gap-3 self-center rounded-3xl border border-teal-900/10 bg-white px-6 py-12">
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
          <View style={cellStyle} className={single ? 'flex-row gap-6' : undefined}>
            <PetCard pet={item} onOpen={() => router.push({ pathname: '/pet/[id]', params: { id: item.id } })}
              onEdit={readOnly || saving ? undefined : () =>
                router.push({ pathname: '/pet/new', params: { id: item.id } })} />
            {single && (
              <View style={[cardShadow, { width: '39%' }]} className="mb-4 justify-center gap-3 rounded-3xl border border-amber-100 bg-cream p-6">
                <View className="w-40 self-center"><PetIllustration /></View>
                <Text accessibilityRole="header" className="text-xl font-extrabold text-teal-950">Heading out with {item.name}?</Text>
                <Text className="text-base leading-6 text-slate-600">
                  Open Quick-Pass and check for “Saved offline” beside each sticker. Stay signed in on this device.
                </Text>
                <Button label="Explore nearby spots" secondary icon={<MapPinned size={19} color="#115e59" />}
                  onPress={() => router.push('/radar')} />
              </View>
            )}
          </View>
        )}
      />
    </SafeAreaView>
  );
}
