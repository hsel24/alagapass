import Cloud from 'lucide-react-native/icons/cloud';
import Download from 'lucide-react-native/icons/download';
import ImageIcon from 'lucide-react-native/icons/image';
import PawPrint from 'lucide-react-native/icons/paw-print';
import X from 'lucide-react-native/icons/x';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { sage } from '../lib/surfaces.json';
import { displayDay, displaySync, latestRecords } from '../lib/passport';
import { hasLocalSticker, inspectSticker, passportAvatar } from '../lib/recordMedia';
import { usePassport } from '../lib/records';
import type { HealthRecord, Pet } from '../types/database';
import { Avatar } from './Avatar';
import { Brand, Button, Heading } from './ui';
import { VaccineBadge } from './VaccineBadge';

function ProofStatus({ owner, row, caching }: { owner: string; row: HealthRecord; caching: boolean }) {
  const [saved, setSaved] = useState<boolean>();
  useEffect(() => {
    let live = true;
    async function check() {
      try {
        const present = await hasLocalSticker(owner, row);
        if (live) setSaved(present);
      } catch {
        if (live) setSaved(false);
      }
    }
    if (!caching) void check();
    return () => { live = false; };
  }, [owner, row, caching]);
  const checking = caching || saved === undefined;
  const ready = !checking && saved;
  return (
    <View className={`flex-row items-center gap-1.5 rounded-full px-3 py-2 ${ready ? 'bg-mint-soft' : 'bg-surface-muted'}`}>
      {checking ? <ActivityIndicator color="#475d62" size="small" /> : ready
        ? <Download color="#075449" size={15} /> : <Cloud color="#475d62" size={16} />}
      <Text accessibilityLiveRegion="polite" className={`text-sm font-bold ${ready ? 'text-brand-dark' : 'text-ink-muted'}`}>
        {checking ? 'Checking sticker…' : ready ? 'Saved offline' : 'Online only'}
      </Text>
    </View>
  );
}

function Sticker({ owner, row, offline, close }: {
  owner: string; row: HealthRecord; offline: boolean; close: () => void;
}) {
  const [uri, setUri] = useState<string>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    void inspectSticker(owner, row, offline).then(value => {
      if (active) setUri(value);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [owner, row, offline]);
  return (
    <View className="w-full max-w-3xl flex-1 self-center gap-4 p-5">
      <Text className="text-xl font-bold text-ink">{row.label} · {displayDay(row.administered_on)}</Text>
      {failed ? (
        <Text className="flex-1 text-base text-slate-800">Photo unavailable. Reconnect and refresh the passport.</Text>
      ) : uri ? (
        <Image accessibilityLabel="Vaccine sticker photo" source={{ uri }} resizeMode="contain"
          className="w-full flex-1" onError={() => setFailed(true)} />
      ) : <ActivityIndicator className="flex-1" color="#0f766e" />}
      <Button label="Back to pass" onPress={close} />
    </View>
  );
}

export function QuickPassModal({ pet, onClose }: { pet: Pet; onClose: () => void }) {
  const { snapshot, status, offline, caching } = usePassport(pet.id);
  const [selected, select] = useState<string>();
  const vaccines = latestRecords((snapshot?.records ?? []).filter(row =>
    row.pet_id === pet.id && row.category === 'vaccine'));
  const rabies = vaccines.find(row => row.label.trim().toLowerCase() === 'anti-rabies');
  const core = vaccines.filter(row => row !== rabies);
  const proof = vaccines.find(row => row.id === selected);
  const closePhoto = () => select(undefined);

  return (
    <Modal visible animationType="slide" onRequestClose={proof ? closePhoto : onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: sage }}>
        <View className="w-full max-w-xl flex-row items-center justify-between self-center px-4 py-3">
          <Brand />
          <Pressable accessibilityRole="button" accessibilityLabel="Close pass" onPress={onClose}
            className="min-h-11 flex-row items-center gap-1 rounded-full bg-white px-4">
            <X color="#134e4a" size={19} /><Text className="font-bold text-ink">Close</Text>
          </Pressable>
        </View>
        {proof ? (
          <Sticker key={proof.sticker_path} owner={pet.owner_id} row={proof} offline={offline} close={closePhoto} />
        ) : (
          <ScrollView>
            <View className="w-full max-w-xl self-center px-3 pb-10 pt-1">
              <View className="ap-foil rounded-[30px] bg-teal-700 p-[2px]">
                <View className="overflow-hidden rounded-[28px] bg-white">
                  <View className="ap-pass gap-4 overflow-hidden bg-teal-950 p-5 md:p-6">
                    <View pointerEvents="none" className="absolute -right-8 -top-10 opacity-10">
                      <PawPrint size={168} color="white" strokeWidth={1} />
                    </View>
                    <Heading className="text-3xl text-white">Quick-Pass</Heading>
                    <View className="flex-row items-center gap-4 rounded-3xl border border-white/20 bg-white/10 p-3">
                      <Avatar species={pet.species} uri={passportAvatar(pet)} />
                      <View className="flex-1 items-start gap-1.5">
                        <Heading className="text-2xl text-white">{pet.name}</Heading>
                        <Text className="max-w-full rounded-xl bg-mint-soft px-2.5 py-1 font-bold text-ink">
                          {[pet.species, pet.breed].filter(Boolean).join(' · ')}
                        </Text>
                      </View>
                    </View>
                    <View className="gap-1">
                      <Text className="font-bold text-white">Owner-entered profile · Vaccine history</Text>
                      <Text className="text-sm text-teal-100">
                        {offline ? 'Offline · ' : status !== 'ready' && snapshot ? 'Saved copy · ' : ''}
                        {snapshot ? 'Synced ' + displaySync(snapshot.savedAt) : status === 'loading'
                          ? 'Loading records…' : 'No saved records. Connect and refresh the passport.'}
                      </Text>
                    </View>
                  </View>
                  <View className="px-5 md:px-6">
                    {snapshot && !rabies && <Text className="py-4 text-base text-ink-muted">Anti-Rabies · No record</Text>}
                    {(rabies ? [rabies, ...core] : core).map(row => (
                      <View key={row.id} className="gap-3 border-b border-surface-line py-5">
                        <View className="flex-row flex-wrap items-center justify-between gap-2">
                          <Text className="max-w-full text-xl font-extrabold tracking-tight text-ink">{row.label}</Text>
                          <VaccineBadge nextDueOn={row.next_due_on} />
                        </View>
                        <View className="flex-row flex-wrap justify-between gap-2">
                          <Text className="text-base text-ink-muted">Given {displayDay(row.administered_on)}</Text>
                          <Text className="text-base font-bold text-ink">
                            {row.next_due_on ? 'Next due ' + displayDay(row.next_due_on) : 'No due date recorded'}
                          </Text>
                        </View>
                        {row.sticker_path && (
                          <View className="flex-row flex-wrap items-center justify-between gap-2">
                            <Button secondary label="Inspect sticker" icon={<ImageIcon size={19} color="#115e59" />}
                              onPress={() => select(row.id)} />
                            <ProofStatus key={row.sticker_path + String(caching) + String(offline)}
                              owner={pet.owner_id} row={row} caching={caching} />
                          </View>
                        )}
                      </View>
                    ))}
                    {snapshot && !core.length && <Text className="py-4 text-base text-ink-muted">Core vaccines · No other records</Text>}
                  </View>
                  <View className="gap-1 border-t border-dashed border-teal-900/25 bg-cream px-5 py-4 md:px-6">
                    <Text className="font-bold text-ink">Owner-entered records</Text>
                    <Text className="leading-5 text-ink-muted">Dates are unverified. Venues set their own entry rules and may require the original booklet.</Text>
                  </View>
                </View>
              </View>
            </View>
          </ScrollView>
        )}
      </SafeAreaView>
    </Modal>
  );
}
