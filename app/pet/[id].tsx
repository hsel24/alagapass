import { useLocalSearchParams, useRouter } from 'expo-router';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import IdCard from 'lucide-react-native/icons/id-card';
import Plus from 'lucide-react-native/icons/plus';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Alert } from '../../lib/alert';
import { sage } from '../../lib/surfaces.json';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '../../components/Avatar';
import { CareSummary } from '../../components/CareSummary';
import { EventSummary } from '../../components/EventSummary';
import { FurparentTools } from '../../components/FurparentTools';
import { WellnessTracker } from '../../components/WellnessTracker';
import { useAuth } from '../../lib/auth';
import { QuickPassModal } from '../../components/QuickPassModal';
import { VaccineBadge } from '../../components/VaccineBadge';
import { Button, Eyebrow, Heading, PawStamp, PassportSkeleton, cardShadow, pageWidth, useLayout } from '../../components/ui';
import { categoryNames, displayDay, displaySync, isEvent, latestRecords } from '../../lib/passport';
import { passportAvatar } from '../../lib/recordMedia';
import { usePets } from '../../lib/pets';
import { usePassport } from '../../lib/records';
import type { HealthRecord } from '../../types/database';

export default function PassportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { desktop, topNav } = useLayout();
  const router = useRouter();
  const { account } = useAuth();
  const { status: petsStatus } = usePets();
  const { pet, passport, snapshot, status, warning, offline, readOnly, retry, caching } = usePassport(id);
  const [show, setShow] = useState(false);
  const latest = new Set(latestRecords(snapshot?.records ?? []).map(row => row.id));
  const stale = offline || status === 'failed';
  const back = () => router.canGoBack() ? router.back() : router.replace('/');
  const edit = (recordId?: string) => router.push({
    pathname: '/record/new', params: recordId ? { petId: id, recordId } : { petId: id },
  });

  function confirmDelete(row: HealthRecord) {
    Alert.alert('Delete record?', `Remove ${row.label} from ${displayDay(row.administered_on)}${row.sticker_path ? ' and its sticker' : ''}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => {
        void passport?.delete(row.id).catch(() => Alert.alert('Could not delete', 'Refresh and try again.'));
      } },
    ]);
  }

  return (
    <SafeAreaView edges={topNav ? ['bottom', 'left', 'right'] : undefined} style={{ flex: 1, backgroundColor: sage }}>
      <ScrollView className="ap-canvas">
        <View className="ap-reveal w-full self-center gap-5 px-5 pb-10 pt-2" style={{ maxWidth: desktop && pet ? pageWidth : 576 }}>
          <Pressable accessibilityRole="button" onPress={back} className="min-h-12 flex-row items-center gap-2 self-start">
            <ArrowLeft color="#115e59" size={20} /><Text className="font-semibold text-teal-800">My Pets</Text>
          </Pressable>
          {!pet ? (petsStatus === 'loading' ? <PassportSkeleton /> :
            <Text className="rounded-2xl bg-amber-100 p-5 text-base text-amber-950">Pet unavailable. Check My Pets and refresh.</Text>
          ) : (
            <>
              <View className="gap-6" style={{ flexDirection: desktop ? 'row' : 'column' }}>
                <View className="gap-4" style={{ width: desktop ? '36%' : '100%' }}>
                  <View style={cardShadow} className="ap-pass overflow-hidden gap-4 rounded-3xl border border-teal-700 bg-teal-950 p-5 lg:p-6">
                    <PawStamp />
                    <Eyebrow inverse>Health passport</Eyebrow>
                    <View className="flex-row items-center gap-4">
                      <Avatar species={pet.species} uri={passportAvatar(pet)} />
                      <View className="flex-1 gap-1">
                        <Heading className="text-3xl text-white">{pet.name}</Heading>
                        <Text className="text-base text-teal-50">{[pet.species, pet.breed].filter(Boolean).join(' · ')}</Text>
                        {pet.birth_date && <Text className="text-sm text-teal-100">Born {displayDay(pet.birth_date)}</Text>}
                      </View>
                    </View>
                    {snapshot && (
                      <View className="flex-row gap-4 rounded-2xl border border-white/15 bg-white/10 p-3">
                        <View className="flex-1">
                          <Text className="text-xl font-bold text-white">{snapshot.records.length}</Text>
                          <Text className="text-sm text-teal-100">Records</Text>
                        </View>
                        <View className="flex-1 border-l border-white/25 pl-4">
                          <Text className="text-xl font-bold text-white">{snapshot.records.filter(row => row.sticker_path).length}</Text>
                          <Text className="text-sm text-teal-100">Stickers attached</Text>
                        </View>
                      </View>
                    )}
                    <Button label="Show Guard / Groomer Pass" secondary icon={<IdCard size={20} color="#115e59" />}
                      onPress={() => setShow(true)} />
                    <Button icon={<Plus size={18} color="white" />} label="Log Record" disabled={readOnly} onPress={() => edit()} />
                  </View>
                  <View className={`gap-2 rounded-2xl border p-4 ${stale ? 'border-amber-200 bg-sand' : 'border-teal-900/10 bg-mint-soft'}`}>
                    {stale && <Text className="font-bold text-amber-900">{offline ? 'Offline' : 'Refresh failed'} · Read only</Text>}
                    <Text className="text-sm text-slate-600">
                      {snapshot ? 'Last synced ' + displaySync(snapshot.savedAt) : stale
                        ? 'Connect and refresh to save a passport for offline use.' : 'Loading passport…'}
                    </Text>
                    {caching && <Text className="text-teal-800">Saving offline copy…</Text>}
                    {!!warning && <Text className="text-amber-900">{warning}</Text>}
                    {(stale || !!warning) && <Button label="Refresh" secondary onPress={retry} />}
                  </View>
                  {snapshot && <CareSummary records={snapshot.records} stale={stale} />}
                  {account && <FurparentTools key={account.userId + pet.id} cache={account} pet={pet} />}
                </View>
                <View className="gap-4" style={{ flex: desktop ? 1 : undefined }}>
                  {account && <WellnessTracker key={account.userId + pet.id} cache={account} petId={pet.id} />}
                  <Heading className="text-2xl text-ink">Timeline</Heading>
                  {!snapshot && status === 'loading' && <PassportSkeleton timeline />}
                  {snapshot && !snapshot.records.length && (
                    <Text className="rounded-2xl bg-cream p-6 text-base leading-6 text-slate-600">No records yet. Log a vaccination, preventive, bite, scratch, clinic or grooming visit.</Text>
                  )}
                  {snapshot?.records.map(row => (
                    <View key={row.id} style={cardShadow} className="ap-card gap-3 rounded-3xl border border-surface-line bg-surface p-5 lg:p-6">
                      {isEvent(row.category) ? <EventSummary row={row} /> : (
                        <>
                          <View className="flex-row flex-wrap items-center justify-between gap-2">
                            <Text className="font-medium text-slate-600">{categoryNames[row.category]}</Text>
                            {latest.has(row.id) ? <VaccineBadge nextDueOn={row.next_due_on} /> :
                              <Text className="text-xs font-bold uppercase text-slate-500">Previous dose</Text>}
                          </View>
                          <Text className="text-xl font-bold text-teal-950">{row.label}</Text>
                          <Text className="text-base text-slate-700">Given {displayDay(row.administered_on)}</Text>
                          <Text className="font-semibold text-slate-800">
                            {row.next_due_on ? 'Next due ' + displayDay(row.next_due_on) : 'No due date recorded'}
                          </Text>
                        </>
                      )}
                      {!!(row.clinic || row.vet) && <Text className="text-slate-700">{[row.clinic, row.vet].filter(Boolean).join(' · ')}</Text>}
                      {!!row.notes && <Text className="text-slate-600">{row.notes}</Text>}
                      {isEvent(row.category) && !row.notes && (
                        <Text className="text-sm text-slate-600">Connect and refresh for private details.</Text>
                      )}
                      {!!row.sticker_path && <Text className="text-sm text-teal-800">Sticker attached</Text>}
                      {!readOnly && (
                        <View className="mt-1 flex-row justify-between border-t border-stone-100">
                          <Pressable accessibilityRole="button" className="min-h-11 justify-center" onPress={() => edit(row.id)}>
                            <Text className="font-bold text-teal-800">Edit record</Text>
                          </Pressable>
                          <Pressable accessibilityRole="button" className="min-h-11 justify-center" onPress={() => confirmDelete(row)}>
                            <Text className="font-semibold text-red-700">Delete</Text>
                          </Pressable>
                        </View>
                      )}
                    </View>
                  ))}
                </View>
              </View>
              {show && <QuickPassModal pet={pet} onClose={() => setShow(false)} />}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
