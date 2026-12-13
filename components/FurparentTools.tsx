import ChevronRight from 'lucide-react-native/icons/chevron-right';
import HeartPulse from 'lucide-react-native/icons/heart-pulse';
import ListChecks from 'lucide-react-native/icons/list-checks';
import X from 'lucide-react-native/icons/x';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { PetCache } from '../lib/cache';
import { presets } from '../lib/outings';
import { displaySync } from '../lib/passport';
import { useOuting } from '../lib/useOuting';
import type { Pet } from '../types/database';
import { EmergencyCard } from './EmergencyCard';
import { OutingChecklist } from './OutingChecklist';
import { Button, Skeleton, cardShadow } from './ui';

const titles = {
  checklist: 'Mall & Travel Readiness Checklist',
  emergency: 'Lost-Pet & Emergency Details',
};

export function FurparentTools({ cache, pet }: { cache: PetCache; pet: Pet }) {
  const [tool, setTool] = useState<keyof typeof titles | null>(null);
  const { snapshot, offline, warning, status, locked, saving, save, retry } = useOuting(cache, pet.id);
  const row = snapshot?.outing;
  const stale = offline || status === 'failed';
  const close = () => { if (!saving) setTool(null); };
  const notice = (
    <>
      {stale && <Text accessibilityRole="alert" className="rounded-xl bg-amber-50 p-3 leading-5 text-amber-950">
        {offline ? 'Offline' : 'Could not confirm changes. Refresh before editing.'} · Read only. {snapshot
          ? 'Last synced ' + displaySync(snapshot.savedAt) : 'Connect and sync to open these tools.'}
      </Text>}
      {warning && <Text accessibilityRole="alert" className="text-amber-900">Could not save the encrypted offline copy. Check device storage.</Text>}
      {(stale || warning) && <Button label="Refresh tools" secondary disabled={saving} onPress={retry} />}
      {!stale && status === 'loading' && (row ? <Text className="text-slate-600">Refreshing saved copy…</Text>
        : <Skeleton label="Loading outing tools" />)}
    </>
  );

  return (
    <View style={cardShadow} className="gap-3 rounded-3xl border border-teal-900/10 bg-white p-4">
      <Text accessibilityRole="header" className="text-xl font-bold text-teal-950">Out &amp; about</Text>
      {!tool && notice}
      {row && (['checklist', 'emergency'] as const).map(name => (
        <Pressable key={name} accessibilityRole="button" accessibilityLabel={titles[name]} onPress={() => setTool(name)}
          className="min-h-16 flex-row items-center gap-3 rounded-2xl bg-stone-50 p-3 hover:bg-teal-50 active:opacity-75">
          {name === 'checklist' ? <ListChecks size={23} color="#0f766e" /> : <HeartPulse size={23} color="#b45309" />}
          <View className="flex-1 gap-1">
            <Text className="text-base font-bold text-teal-950">{titles[name]}</Text>
            <Text className="text-sm text-slate-600">{name === 'checklist'
              ? `${row.checked_items.length} of ${presets.length + row.custom_items.length} checked`
              : 'Private card · Preview and copy'}</Text>
          </View>
          <ChevronRight size={18} color="#115e59" />
        </Pressable>
      ))}
      {tool && row && (
        <Modal transparent animationType="fade" onRequestClose={close}>
          <SafeAreaView style={{ flex: 1, backgroundColor: 'rgba(4,47,46,0.6)' }}>
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
              <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 12 }}>
                <View accessibilityViewIsModal className="w-full max-w-xl self-center gap-4 rounded-3xl bg-white p-5">
                  <View className="flex-row items-start gap-2">
                    <View className="flex-1 gap-1">
                      <Text className="font-semibold text-teal-700">{pet.name}</Text>
                      <Text accessibilityRole="header" className="text-2xl font-bold text-teal-950">{titles[tool]}</Text>
                    </View>
                    <Pressable accessibilityRole="button" accessibilityLabel="Close" disabled={saving} onPress={close}
                      className="h-12 w-12 items-center justify-center rounded-full bg-teal-50">
                      <X size={20} color="#115e59" />
                    </Pressable>
                  </View>
                  {notice}
                  {tool === 'checklist'
                    ? <OutingChecklist list={row} locked={locked} save={save} />
                    : <EmergencyCard pet={pet} details={row} locked={locked} save={save} />}
                  {saving && <Text accessibilityLiveRegion="polite" className="text-teal-800">Saving…</Text>}
                </View>
              </ScrollView>
            </KeyboardAvoidingView>
          </SafeAreaView>
        </Modal>
      )}
    </View>
  );
}
