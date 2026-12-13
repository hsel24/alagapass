import Copy from 'lucide-react-native/icons/copy';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { copyText } from '../lib/clipboard';
import { cleanDetails, emergencySummary } from '../lib/outings';
import type { EmergencyDetails, Pet } from '../types/database';
import { Button, Field } from './ui';

export function EmergencyCard({ pet, details, locked, save }: {
  pet: Pet; details: EmergencyDetails; locked: boolean; save: (changes: EmergencyDetails) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState<EmergencyDetails | null>(null);
  const [message, setMessage] = useState('');
  const summary = emergencySummary(pet, details);

  async function copy() {
    const copied = await copyText(summary);
    setMessage(copied ? 'Emergency summary copied.' : 'Clipboard unavailable. Select the summary above to copy it manually.');
  }

  async function submit() {
    if (!draft) return;
    setMessage('');
    try {
      if (await save(cleanDetails(draft))) setDraft(null);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Check your details.');
    }
  }

  if (draft) return (
    <View className="gap-4">
      <Field label="Emergency contact phone" keyboardType="phone-pad" placeholder="+63 917 123 4567"
        maxLength={32} value={draft.contact_phone} onChangeText={contact_phone => setDraft({ ...draft, contact_phone })} />
      <Field label="Microchip / tag ID" maxLength={80} autoCapitalize="none" autoCorrect={false}
        value={draft.tag_id} onChangeText={tag_id => setDraft({ ...draft, tag_id })} />
      <Field label="Distinctive markings" multiline maxLength={300} placeholder="e.g. White patch on left ear"
        value={draft.markings} onChangeText={markings => setDraft({ ...draft, markings })} />
      <Field label="Medical / allergy notes" multiline maxLength={500}
        value={draft.medical_notes} onChangeText={medical_notes => setDraft({ ...draft, medical_notes })} />
      <Text className="leading-5 text-slate-600">All fields are optional. Clear a field and save to remove it. Details stay off Quick-Pass.</Text>
      {!!message && <Text accessibilityRole="alert" className="text-red-800">{message}</Text>}
      <Button label="Save emergency details" disabled={locked} onPress={submit} />
      <Button label="Cancel" secondary onPress={() => { setDraft(null); setMessage(''); }} />
    </View>
  );

  return (
    <View className="gap-4">
      <View className="gap-2 rounded-2xl border border-amber-200 bg-cream p-4">
        <Text className="text-xs font-bold uppercase tracking-widest text-amber-900">Summary preview</Text>
        <Text selectable className="text-base font-medium leading-7 text-slate-900">{summary}</Text>
      </View>
      {!details.contact_phone && <Text className="font-semibold text-amber-900">Add a phone number so a finder can reach you.</Text>}
      <Text className="leading-5 text-slate-600">Copy includes everything in the preview. Share only with people you trust.</Text>
      <Button label="Copy Emergency Summary" icon={<Copy size={17} color="#fff" />} onPress={copy} />
      {!!message && <Text accessibilityRole="alert" className="font-semibold text-teal-900">{message}</Text>}
      <Button label="Edit emergency details" secondary disabled={locked} onPress={() => { setDraft(details); setMessage(''); }} />
    </View>
  );
}
