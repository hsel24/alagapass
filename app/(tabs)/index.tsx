import { useRouter } from 'expo-router';
import MapPinned from 'lucide-react-native/icons/map-pinned';
import Plus from 'lucide-react-native/icons/plus';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import WifiOff from 'lucide-react-native/icons/wifi-off';
import { FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SignOut } from '../../components/DesktopHeader';
import { PetCard } from '../../components/PetCard';
import { FurparentTip, PassportSetup } from '../../components/PetGuides';
import { Brand, Button, Eyebrow, Heading, PawStamp, cardShadow, PetListSkeleton, useCardGrid, useLayout } from '../../components/ui';
import { displaySync } from '../../lib/passport';
import { usePets } from '../../lib/pets';
import { sage } from '../../lib/surfaces.json';

export default function MyPetsScreen() {
  const router = useRouter();
  const { desktop, topNav } = useLayout();
  const { snapshot, status, offline, readOnly, saving, refresh, warning } = usePets();
  const count = snapshot?.pets.length;
  const loading = status === 'loading' && !offline;
  const stale = offline || status === 'failed';
  const { cellStyle, ...grid } = useCardGrid(count !== 1);
  const tip = <FurparentTip firstPet={count === 0} />;

  return (
    <SafeAreaView edges={topNav ? ['bottom', 'left', 'right'] : ['top', 'left', 'right']} style={{ flex: 1, backgroundColor: sage }}>
      <FlatList className="ap-canvas" key={grid.numColumns} {...grid}
        data={snapshot?.pets ?? []} keyExtractor={pet => pet.id}
        refreshing={loading && !!snapshot} onRefresh={refresh}
        ListHeaderComponent={
          <View className="ap-reveal mb-5 gap-4">
            {!topNav && (
              <View className="flex-row items-center justify-between">
                <Brand />
                <SignOut />
              </View>
            )}
            <View className="gap-5 lg:flex-row">
              <View style={cardShadow} className="ap-editorial overflow-hidden justify-center gap-3 rounded-3xl bg-teal-950 p-5 lg:flex-1 lg:p-7">
                <PawStamp />
                <View className="flex-row flex-wrap items-center justify-between gap-3">
                  <View className="gap-1">
                    <Eyebrow inverse>Passport collection</Eyebrow>
                    <Heading className="text-3xl text-white lg:text-4xl">My Pets</Heading>
                  </View>
                  {count !== undefined && (
                    <Text className="rounded-full bg-mint-soft px-3 py-1.5 font-bold text-brand-dark">
                      {count} {count === 1 ? 'pet' : 'pets'}
                    </Text>
                  )}
                </View>
                <View className={`flex-row items-center gap-2 rounded-2xl ${stale ? 'bg-sand px-3 py-2' : ''}`}>
                  {stale && <WifiOff size={19} color="#92400e" />}
                  <View className="flex-1 gap-1">
                    {stale && (
                      <Text accessibilityRole="alert" className="font-bold text-amber-950">
                        {offline ? 'Offline' : 'Unable to refresh'} · Read only
                      </Text>
                    )}
                    <Text className={`text-sm leading-5 ${stale ? 'text-amber-900' : 'text-teal-50'}`}>
                      {snapshot ? (loading ? 'Refreshing · Saved ' : 'Last synced ') + displaySync(snapshot.savedAt)
                        : stale ? 'Connect to load your pets for the first time.' : 'Loading your pets…'}
                    </Text>
                  </View>
                  <Pressable accessibilityRole="button" accessibilityLabel={stale ? 'Retry refresh' : 'Refresh pets'}
                    onPress={refresh} disabled={saving || loading}
                    className="min-h-11 min-w-11 items-center justify-center rounded-full bg-white/10">
                    <RefreshCw size={18} color={stale ? '#92400e' : '#ccfbf1'} />
                  </Pressable>
                </View>
                <View className="flex-row flex-wrap gap-2">
                  <Button label="Add pet" secondary icon={<Plus size={18} color="#075449" />}
                    disabled={readOnly || saving} onPress={() => router.push('/pet/new')} />
                  <Pressable accessibilityRole="button" accessibilityLabel="Explore nearby spots" onPress={() => router.push('/radar')}
                    className="min-h-12 flex-row items-center justify-center gap-2 rounded-2xl border border-white/40 bg-white/10 px-3 py-2">
                    <MapPinned size={19} color="#ffda85" />
                    <View>
                      <Text className="font-bold text-white">Radar</Text>
                      <Text className="text-xs text-teal-100">Vets &amp; spots</Text>
                    </View>
                  </Pressable>
                </View>
              </View>
              {desktop && <View className="w-[43%]">{tip}</View>}
            </View>
            {!!warning && <Text accessibilityRole="alert" className="rounded-2xl bg-sand p-4 text-amber-900">{warning}</Text>}
          </View>
        }
        ListEmptyComponent={loading ? <PetListSkeleton /> : snapshot ? <PassportSetup stale={stale} /> : null}
        ListFooterComponent={!desktop && snapshot ? tip : null}
        renderItem={({ item }) => (
          <View style={cellStyle}>
            <PetCard pet={item} wide={desktop && count === 1}
              onOpen={() => router.push({ pathname: '/pet/[id]', params: { id: item.id } })}
              onEdit={readOnly || saving ? undefined : () =>
                router.push({ pathname: '/pet/new', params: { id: item.id } })} />
          </View>
        )}
      />
    </SafeAreaView>
  );
}
