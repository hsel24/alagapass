import ChevronDown from 'lucide-react-native/icons/chevron-down';
import LocateFixed from 'lucide-react-native/icons/locate-fixed';
import MapPin from 'lucide-react-native/icons/map-pin';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import Search from 'lucide-react-native/icons/search';
import X from 'lucide-react-native/icons/x';
import { useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Keyboard, Pressable, Text, TextInput, View } from 'react-native';
import { sage } from '../../lib/surfaces.json';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PlaceCard } from '../../components/PlaceCard';
import { Button, Heading, RadarListSkeleton, cardShadow, useCardGrid, useLayout } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import type { PetCache } from '../../lib/cache';
import { displaySync } from '../../lib/passport';
import { usePets } from '../../lib/pets';
import { centers, filterPlaces, filters, radii, type Filter } from '../../lib/radar';
import type { NearbyPetPlace } from '../../types/database';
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
  const list = useRef<FlatList<NearbyPetPlace>>(null);
  const searched = filterPlaces(rows, 'All', query);
  const groups = filters.map(label => ({
    label, places: label === 'All' ? searched : filterPlaces(searched, label, ''),
  }));
  const matches = groups.find(group => group.label === filter)?.places ?? [];
  const clearFilters = () => {
    Keyboard.dismiss();
    setQuery('');
    setFilter('All');
  };
  const changeArea = () => {
    Keyboard.dismiss();
    setExpanded(true);
    list.current?.scrollToOffset({ offset: 0, animated: false });
  };
  const loading = status === 'loading';
  const stale = status === 'offline' || status === 'failed';
  const filtered = filter !== 'All' || !!query.trim();
  const nextRadius = radii.find(value => value > radius);

  const { mobile, topNav } = useLayout();
  const { cellStyle, ...grid } = useCardGrid();

  return (
    <SafeAreaView edges={topNav ? ['bottom', 'left', 'right'] : ['top', 'left', 'right']} style={{ flex: 1, backgroundColor: sage }}>
      <FlatList ref={list} className="ap-canvas" key={grid.numColumns} {...grid}
        data={matches} keyExtractor={item => item.id}
        keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        onRefresh={refresh} refreshing={loading && !!savedAt}
        ListHeaderComponent={
          <View className="ap-reveal mb-4 gap-4">
            <Heading className="text-3xl text-ink lg:text-4xl">Vet &amp; Spot Radar</Heading>
            <View style={cardShadow} className="ap-pass gap-3 rounded-3xl bg-teal-950 p-4 lg:p-6">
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
              <View className="gap-3" style={{ flexDirection: !mobile ? 'row' : 'column' }}>
                <View style={{ flex: !mobile ? 1 : undefined }} className="flex-row items-center gap-2 rounded-2xl bg-white px-3">
                  <Search size={18} color="#64748b" />
                  <TextInput accessibilityLabel="Search places" placeholder="Search name or address" value={query}
                    onChangeText={setQuery} autoCorrect={false} returnKeyType="search" placeholderTextColor="#64748b"
                    className="min-h-12 flex-1 text-base text-slate-900" />
                  {!!query && <Pressable accessibilityRole="button" accessibilityLabel="Clear search"
                    onPress={() => setQuery('')} hitSlop={10}><X size={18} color="#475569" /></Pressable>}
                </View>
                <View className="flex-row gap-1" style={{ width: !mobile ? '44%' : '100%' }}>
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
              {groups.map(({ label, places }) => (
                <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: filter === label }}
                  onPress={() => { Keyboard.dismiss(); setFilter(label === filter ? 'All' : label); }}
                  className={`min-h-11 flex-row items-center gap-2 rounded-full border px-3 active:opacity-75 ${filter === label ? 'border-teal-800 bg-teal-800' : 'border-stone-300 bg-white'}`}>
                  <Text className={`font-semibold ${filter === label ? 'text-white' : 'text-slate-700'}`}>{label}</Text>
                  {(!loading || !!savedAt) && (
                    <Text className={`rounded-full px-2 py-0.5 text-xs font-bold ${filter === label ? 'bg-teal-100 text-teal-950' : 'bg-stone-100 text-slate-600'}`}>
                      {places.length}
                    </Text>
                  )}
                </Pressable>
              ))}
            </View>
            {filter === '24/7 Emergency Vet' && (
              <Text className="rounded-2xl bg-rose-50 p-3 font-semibold leading-5 text-rose-900">24/7 is a listed service. Call first to check if the clinic can take your pet now.</Text>
            )}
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
              <View className="flex-row flex-wrap items-center justify-between gap-2">
                <View className="max-w-full gap-1">
                  <Text accessibilityLiveRegion="polite" className="text-lg font-bold text-teal-950">
                    {matches.length} {matches.length === 1 ? 'place' : 'places'} within {radius} km{matches.length > 1 ? ' · Nearest first' : ''}
                  </Text>
                  <Text className="text-sm text-slate-600">Straight-line distance from {center.label}</Text>
                </View>
                {filtered && matches.length > 0 && (
                  <Pressable accessibilityRole="button" onPress={clearFilters} className="min-h-11 justify-center px-2">
                    <Text className="font-bold text-teal-800">Clear filters</Text>
                  </Pressable>
                )}
              </View>
            )}
          </View>
        }
        ListEmptyComponent={loading ? <RadarListSkeleton /> : (!stale || !!savedAt) ? (
          <View className="w-full max-w-xl self-center gap-4 rounded-3xl border border-stone-200 bg-white p-5">
            <Text className="text-xl font-bold text-teal-950">No matches within {radius} km</Text>
            <Text className="leading-5 text-slate-700">{!rows.length
              ? `Try another area near ${center.label}${nextRadius ? ' or expand the radius' : ''}.`
              : !searched.length
                ? 'No name or address matches your search. Try fewer words.'
                : filter === 'Accepts GCash'
                  ? 'Only places that list GCash appear here. Ask the branch about payment options.'
                  : `No results for “${filter}” here. Try another filter or area.`}</Text>
            {filter !== 'All' && searched.length > 0 && !!query.trim() && (
              <Button label="Show all categories" secondary onPress={() => setFilter('All')} />
            )}
            {filtered && <Button label="Clear filters" secondary onPress={clearFilters} />}
            {!!nextRadius && <Button label={`Expand to ${nextRadius} km`} onPress={() => setRadius(nextRadius)} />}
            <Button label="Change search area" secondary onPress={changeArea} />
          </View>
        ) : null}
        renderItem={({ item }) => <View style={cellStyle}><PlaceCard place={item} /></View>}
      />
    </SafeAreaView>
  );
}
