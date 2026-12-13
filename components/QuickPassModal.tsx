import ImageIcon from 'lucide-react-native/icons/image';
import X from 'lucide-react-native/icons/x';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { displayDay, displaySync, latestRecords } from '../lib/passport';
import { hasLocalSticker, inspectSticker, passportAvatar } from '../lib/recordMedia';
import { usePassport } from '../lib/records';
import type { HealthRecord, Pet } from '../types/database';
import { Avatar } from './Avatar';
import { Button } from './ui';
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
  return (
    <Text className={`text-center text-sm font-semibold ${saved ? 'text-teal-800' : 'text-slate-600'}`}>
      {caching || saved === undefined ? 'Checking sticker…' : saved ? 'Saved offline' : 'Sticker not saved offline'}
    </Text>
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
      <Text className="text-xl font-bold text-teal-950">{row.label} · {displayDay(row.administered_on)}</Text>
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
      <SafeAreaView style={{ flex: 1, backgroundColor: '#ffffff' }}>
        <View className="w-full max-w-3xl flex-row items-center justify-between self-center rounded-b-3xl bg-teal-950 px-5 py-4">
          <View>
            <Text className="text-xs font-bold uppercase tracking-widest text-teal-200">AlagaPass</Text>
            <Text accessibilityRole="header" className="text-2xl font-bold text-white">Quick-Pass</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Close pass" onPress={onClose}
            className="flex-row items-center gap-1 rounded-full bg-white px-3 py-3">
            <X color="#134e4a" size={20} /><Text className="font-bold text-teal-950">Close</Text>
          </Pressable>
        </View>
        {proof ? <Sticker owner={pet.owner_id} row={proof} offline={offline} close={closePhoto} /> : (
          <ScrollView>
            <View className="w-full max-w-xl self-center gap-4 p-5">
              <View className="flex-row items-center gap-4">
                <Avatar species={pet.species} uri={passportAvatar(pet)} />
                <View className="flex-1">
                  <Text className="text-3xl font-extrabold text-teal-950">{pet.name}</Text>
                  <Text className="text-lg text-slate-800">{[pet.species, pet.breed].filter(Boolean).join(' · ')}</Text>
                </View>
              </View>
              <View className="gap-1 rounded-2xl bg-teal-50 p-4">
                <Text className="font-bold text-teal-950">Owner-entered profile · Vaccine history</Text>
                <Text className="text-sm text-teal-950">
                  {offline ? 'Offline · ' : status !== 'ready' && snapshot ? 'Saved copy · ' : ''}
                  {snapshot ? 'Synced ' + displaySync(snapshot.savedAt) : status === 'loading'
                    ? 'Loading records…' : 'No saved records. Connect and refresh the passport.'}
                </Text>
              </View>
              {snapshot && !rabies && <Text className="text-base text-slate-700">Anti-Rabies · No record</Text>}
              {(rabies ? [rabies, ...core] : core).map(row => (
                <View key={row.id} className="gap-2 border-b border-slate-200 pb-4">
                  <View className="flex-row flex-wrap items-center justify-between gap-2">
                    <Text className="text-xl font-bold text-slate-950">{row.label}</Text>
                    <VaccineBadge nextDueOn={row.next_due_on} />
                  </View>
                  <Text className="text-base text-slate-800">Given {displayDay(row.administered_on)}</Text>
                  <Text className="text-lg font-semibold text-slate-950">
                    {row.next_due_on ? 'Next due ' + displayDay(row.next_due_on) : 'No due date recorded'}
                  </Text>
                  {row.sticker_path && (
                    <>
                      <Button secondary label="Inspect sticker" icon={<ImageIcon size={20} color="#115e59" />}
                        onPress={() => select(row.id)} />
                      <ProofStatus key={row.sticker_path + String(caching) + String(offline)} owner={pet.owner_id} row={row} caching={caching} />
                    </>
                  )}
                </View>
              ))}
              {snapshot && !core.length && <Text className="text-base text-slate-700">Core vaccines · No other records</Text>}
              <Text className="leading-5 text-slate-600">Dates reflect the owner’s entries. A venue may still require the original booklet.</Text>
            </View>
          </ScrollView>
        )}
      </SafeAreaView>
    </Modal>
  );
}
