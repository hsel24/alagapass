import ChevronDown from 'lucide-react-native/icons/chevron-down';
import LocateFixed from 'lucide-react-native/icons/locate-fixed';
import MapPin from 'lucide-react-native/icons/map-pin';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import Search from 'lucide-react-native/icons/search';
import X from 'lucide-react-native/icons/x';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PlaceCard } from '../../components/PlaceCard';
import { Button, Skeleton, cardShadow, useCardGrid, useDesktopWeb } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import type { PetCache } from '../../lib/cache';
import { displaySync } from '../../lib/passport';
import { usePets } from '../../lib/pets';
import { centers, filterPlaces, filters, radii, type Filter } from '../../lib/radar';
import { useRadar, useSearchCenter } from '../../lib/useRadar';

export default function RadarScreen() {
  const { account } = useAuth();
  return account ? <Radar key={account.userId} cache={account} /> : null;
}

function Radar({ cache }: { cache: PetCache }) {
  const { offline } = usePets();
  const { center, choose, locate, notice, locating } = useSearchCenter();
  const [expanded, setExpanded] = useState(false);
  const [radius, setRadius] = useState(5);
  const [filter, setFilter] = useState<Filter>('All');
  const [query, setQuery] = useState('');
  const { rows, status, savedAt, cacheError, refresh } = useRadar(cache, center, radius, offline);
  const matches = filterPlaces(rows, filter, query);
  const loading = status === 'loading';
  const stale = status === 'offline' || status === 'failed';
  const filtered = filter !== 'All' || !!query.trim();
  const nextRadius = radii.find(value => value > radius);

  const desktop = useDesktopWeb();
  const { cellStyle, ...grid } = useCardGrid();

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: '#fafaf9' }}>
      <FlatList className="ap-canvas" key={grid.numColumns} {...grid}
        data={matches} keyExtractor={item => item.id}
        keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        onRefresh={refresh} refreshing={loading && !!savedAt}
        ListHeaderComponent={
          <View className="ap-reveal mb-4 gap-4">
            <Text accessibilityRole="header" className="text-3xl font-extrabold tracking-tight text-teal-950 lg:text-4xl">
              Vet &amp; Spot Radar
            </Text>
            <View style={cardShadow} className="gap-3 rounded-3xl bg-teal-950 p-4 lg:p-6">
              <View className="flex-row flex-wrap items-center justify-between gap-2">
                <Pressable accessibilityRole="button" accessibilityLabel={`Search area, ${center.label}`}
                  accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)}
                  className="min-h-11 flex-row items-center gap-2">
                  <MapPin size={19} color="#99f6e4" />
                  <Text className="text-base font-bold text-white">{center.label}</Text>
                  <ChevronDown color="white" size={16} />
                </Pressable>
                <Pressable accessibilityRole="button" disabled={locating} accessibilityLabel="Use my location"
                  onPress={() => { setExpanded(false); void locate(); }}
                  className="min-h-11 flex-row items-center gap-2 rounded-xl bg-teal-800 px-3 active:bg-teal-700">
                  {locating ? <ActivityIndicator color="white" /> : <LocateFixed size={17} color="white" />}
                  <Text className="text-sm font-bold text-white">{locating ? 'Locating…' : 'Use my location'}</Text>
                </Pressable>
              </View>
              {!!notice && <Text accessibilityRole="alert" className="leading-5 text-amber-100">{notice} Using {center.label}. Tap the area name to change it.</Text>}
              {expanded && (
                <View className="flex-row flex-wrap gap-2">
                  {centers.map(item => (
                    <Pressable key={item.label} accessibilityRole="button"
                      accessibilityState={{ selected: center === item }}
                      className="min-h-11 justify-center rounded-xl bg-teal-900 px-3 active:bg-teal-700"
                      onPress={() => { choose(item); setExpanded(false); }}>
                      <Text className="font-semibold text-teal-50">{item.label}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
              <View className="gap-3" style={{ flexDirection: desktop ? 'row' : 'column' }}>
                <View style={{ flex: desktop ? 1 : undefined }} className="flex-row items-center gap-2 rounded-2xl bg-white px-3">
                  <Search size={18} color="#64748b" />
                  <TextInput accessibilityLabel="Search places" placeholder="Search name or address" value={query}
                    onChangeText={setQuery} autoCorrect={false} returnKeyType="search" placeholderTextColor="#64748b"
                    className="min-h-12 flex-1 text-base text-slate-900" />
                  {!!query && <Pressable accessibilityRole="button" accessibilityLabel="Clear search"
                    onPress={() => setQuery('')} hitSlop={10}><X size={18} color="#475569" /></Pressable>}
                </View>
                <View className="flex-row gap-1" style={{ width: desktop ? '44%' : '100%' }}>
                  {radii.map(value => (
                    <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: radius === value }}
                      onPress={() => setRadius(value)}
                      className={`min-h-11 flex-1 items-center justify-center rounded-xl ${radius === value ? 'bg-teal-100' : 'bg-teal-900'}`}>
                      <Text className={`text-sm font-bold ${radius === value ? 'text-teal-950' : 'text-teal-50'}`}>{value} km</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>
            <View className="flex-row flex-wrap gap-2">
              {filters.map(label => (
                <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected: filter === label }}
                  onPress={() => setFilter(label)}
                  className={`min-h-11 justify-center rounded-full border px-3 ${filter === label ? 'border-teal-800 bg-teal-800' : 'border-stone-300 bg-white'}`}>
                  <Text className={`font-semibold ${filter === label ? 'text-white' : 'text-slate-700'}`}>{label}</Text>
                </Pressable>
              ))}
            </View>
            {stale && (
              <View className="flex-row items-center gap-2 rounded-2xl bg-amber-100 p-4">
                <View className="flex-1 gap-1">
                  <Text accessibilityRole="alert" className="font-bold text-amber-950">
                    {offline ? 'Offline' : 'Unable to refresh'} · {savedAt ? 'Saved results only' : 'No saved places'}
                  </Text>
                  <Text className="leading-5 text-amber-900">{savedAt
                    ? `Saved ${displaySync(savedAt)}. Coverage may be incomplete. Distances are estimates.`
                    : 'Connect to load nearby places.'}</Text>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Retry radar" onPress={refresh}
                  className="items-center gap-1 p-2">
                  <RefreshCw size={18} color="#78350f" /><Text className="text-xs font-bold text-amber-900">Retry</Text>
                </Pressable>
              </View>
            )}
            {cacheError && <Text className="text-amber-900">Could not save these places offline. Check device storage.</Text>}
            {loading ? (
              <View className="flex-row items-center gap-2">
                <ActivityIndicator color="#0f766e" />
                <Text className="text-slate-600">{savedAt ? 'Refreshing saved results…' : 'Finding nearby places…'}</Text>
              </View>
            ) : (!stale || !!savedAt) && (
              <Text className="font-medium text-slate-600">
                {matches.length} {matches.length === 1 ? 'place' : 'places'} · Straight-line distance from {center.label}
              </Text>
            )}
          </View>
        }
        ListEmptyComponent={loading ? <Skeleton label="Loading places" /> : (!stale || !!savedAt) ? (
          <View className="w-full max-w-xl self-center gap-4 rounded-3xl border border-stone-200 bg-white p-5">
            <Text className="text-xl font-bold text-teal-950">No matches within {radius} km</Text>
            <Text className="leading-5 text-slate-700">{filter === 'Accepts GCash'
              ? 'Only listings with confirmed GCash support appear here. Ask the venue about payment options.'
              : 'Try a different search area or a larger radius.'}</Text>
            {filtered && <Button label="Clear filters" secondary onPress={() => { setFilter('All'); setQuery(''); }} />}
            {!!nextRadius && <Button label={`Expand to ${nextRadius} km`} onPress={() => setRadius(nextRadius)} />}
          </View>
        ) : null}
        renderItem={({ item }) => <View style={cellStyle}><PlaceCard place={item} /></View>}
      />
    </SafeAreaView>
  );
}
