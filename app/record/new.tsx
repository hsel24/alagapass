import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Camera from 'lucide-react-native/icons/camera';
import Images from 'lucide-react-native/icons/images';
import X from 'lucide-react-native/icons/x';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { sage } from '../../lib/surfaces.json';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DateField } from '../../components/DateField';
import { Button, Field, Heading, Skeleton } from '../../components/ui';
import { categoryNames, isEvent, manilaToday, presets, validDay } from '../../lib/passport';
import { usePets } from '../../lib/pets';
import { usePassport } from '../../lib/records';
import type { HealthRecord } from '../../types/database';

export default function RecordScreen() {
  const { petId, recordId } = useLocalSearchParams<{ petId: string; recordId?: string }>();
  const { snapshot, pet, status } = usePassport(petId);
  const existing = snapshot?.records.find(row => row.id === recordId);
  const router = useRouter();
  const { status: petsStatus } = usePets();
  const close = () => router.canGoBack() ? router.back() : router.replace('/');

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: sage }}>
      {!pet || status !== 'ready' || (recordId && !existing) ? (
        <View className="w-full max-w-lg flex-1 justify-center gap-4 self-center px-6">
          {petId && (pet ? status : petsStatus) === 'loading' ? <Skeleton label="Loading records" /> :
            <Text className="text-center text-lg font-semibold text-teal-950">
              {!pet ? 'Choose a pet from My Pets to log a record.' : status !== 'ready'
                ? 'Connect and refresh the passport to edit this record.' : 'Record unavailable.'}
            </Text>}
          <Button label="Go back" onPress={close} />
        </View>
      ) : <RecordForm key={recordId ?? petId} petId={petId} existing={existing} close={close} />}
    </SafeAreaView>
  );
}

function RecordForm({ petId, existing, close }: { petId: string; existing?: HealthRecord; close: () => void }) {
  const { passport, pet, readOnly, saving } = usePassport(petId);
  const [category, setCategory] = useState<HealthRecord['category']>(existing?.category ?? 'vaccine');
  const [label, setLabel] = useState(existing?.label ?? 'Anti-Rabies');
  const [administered, setAdministered] = useState(existing?.administered_on ?? manilaToday());
  const [due, setDue] = useState(existing?.next_due_on ?? '');
  const [clinic, setClinic] = useState(existing?.clinic ?? '');
  const [vet, setVet] = useState(existing?.vet ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  // undefined keeps an existing sticker, null explicitly removes it.
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>();
  const [error, setError] = useState('');
  const [picking, setPicking] = useState(false);
  const disabled = readOnly || picking;
  const event = isEvent(category);
  const incident = category === 'incident';
  const grooming = category === 'visit' && label === 'Grooming visit';
  const dateLabel = incident ? 'Incident date' : event ? 'Visit date' : 'Administered';
  const categories = (['vaccine', 'deworming', 'tick_flea', 'incident', 'visit'] as const)
    .filter(item => !existing || isEvent(existing.category) === isEvent(item));

  async function choosePhoto(camera: boolean) {
    setPicking(true);
    setError('');
    try {
      if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
        setError('Allow camera access in Settings or choose a photo from the gallery.');
        return;
      }
      const launch = camera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
      const result = await launch({ mediaTypes: ['images'], allowsEditing: true, quality: 0.9 });
      if (!result.canceled) setPhoto(result.assets[0]);
    } catch {
      setError('Could not open the camera or gallery. Check permissions and try again.');
    } finally {
      setPicking(false);
    }
  }

  async function save() {
    if (!passport || disabled) return;
    const given = administered.trim();
    const next = due.trim();
    if (!label.trim()) return setError('Enter a record name.');
    if (!validDay(given) || given > manilaToday()) return setError(event
      ? 'Enter a valid incident or visit date up to today.' : 'Enter a valid administration date up to today.');
    if (next && (!validDay(next) || next < given)) return setError(event
      ? 'Follow-up must be a valid date on or after the event.' : 'Next due must be a valid date on or after administration.');
    if (event && !notes.trim()) return setError('Add details about what happened.');
    setError('');
    try {
      await passport.save({
        category, label: label.trim(), administered_on: given, next_due_on: next || null,
        clinic: clinic.trim() || null, vet: vet.trim() || null, notes: notes.trim() || null,
      }, existing?.id, event ? null : photo);
      close();
    } catch {
      setError(event ? 'Could not save this entry. Check your connection and try again.' :
        'Could not save this record. Check your connection and use a smaller photo if needed.');
    }
  }

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView className="ap-canvas" keyboardShouldPersistTaps="handled">
        <View className="w-full max-w-2xl ap-reveal self-center gap-5 px-5 py-5 md:my-8 md:rounded-3xl md:border md:border-surface-line md:bg-white md:p-8">
          <View className="flex-row items-center justify-between">
            <View className="flex-1">
              <Heading className="text-3xl text-ink">{existing ? 'Edit record' : 'Log Record'}</Heading>
              <Text className="text-base font-medium text-teal-800">{pet?.name}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} disabled={saving}
              className="rounded-full bg-stone-200 p-3"><X size={20} color="#134e4a" /></Pressable>
          </View>
          <View className="gap-2">
            <Text className="font-semibold text-slate-700">Category</Text>
            <View className="flex-row flex-wrap gap-2">
              {categories.map(item => (
                <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: category === item }}
                  disabled={disabled} onPress={() => {
                    if (category !== item) {
                      setError('');
                      if (event !== isEvent(item)) {
                        setDue('');
                        setPhoto(undefined);
                      }
                      setCategory(item);
                      setLabel(presets[item][0] ?? '');
                    }
                  }}
                  className={`min-h-11 justify-center rounded-xl px-3 ${category === item ? 'bg-teal-800' : 'bg-stone-200'}`}>
                  <Text className={`font-bold ${category === item ? 'text-white' : 'text-slate-800'}`}>{categoryNames[item]}</Text>
                </Pressable>
              ))}
            </View>
          </View>
          <View className="gap-3">
            {event && <Text className="font-semibold text-slate-700">{incident ? 'Incident type' : 'Visit type'}</Text>}
            <View className="flex-row flex-wrap gap-2">
              {presets[category].map(item => (
                <Pressable key={item} accessibilityRole="button" accessibilityLabel={'Use ' + item}
                  accessibilityState={{ selected: label === item }} disabled={disabled} onPress={() => setLabel(item)}
                  className={`min-h-11 justify-center rounded-full border px-3 ${label === item ? 'border-teal-700 bg-teal-50' : 'border-stone-300 bg-white'}`}>
                  <Text className="font-semibold text-teal-950">{item}</Text>
                </Pressable>
              ))}
            </View>
            {!event && <Field label="Record name" value={label} editable={!disabled} onChangeText={setLabel} />}
          </View>
          {event && (
            <View className="gap-2 rounded-2xl border border-teal-100 bg-teal-50 p-4">
              <Text className="font-bold text-teal-950">Private timeline entry</Text>
              <Text className="leading-5 text-teal-900">Only the type and dates are saved offline. This entry stays off Quick-Pass.</Text>
              <Field label={incident ? 'Incident details' : 'Visit details'} value={notes} onChangeText={value => { setNotes(value); setError(''); }}
                placeholder={incident ? 'What happened and where?' : 'Reason for the visit and what was done'}
                editable={!disabled} multiline style={{ minHeight: 88, textAlignVertical: 'top' }} />
            </View>
          )}
          <DateField label={dateLabel} value={administered} onChangeText={value => { setAdministered(value); setError(''); }}
            editable={!disabled} />
          <DateField given={administered} followUp={event} label={event ? 'Follow-up date (optional)' : 'Next due (optional)'} value={due} onChangeText={value => { setDue(value); setError(''); }}
            editable={!disabled} />
          {event && (
            <Text className="leading-5 text-slate-600">Use YYYY-MM-DD. A follow-up appears in Upcoming &amp; Overdue Care. Clear the date to remove the reminder.</Text>
          )}
          <Field label={grooming ? 'Grooming salon (optional)' : 'Clinic (optional)'} value={clinic} onChangeText={setClinic} editable={!disabled} />
          <Field label={grooming ? 'Groomer (optional)' : 'Vet (optional)'} value={vet} onChangeText={setVet} editable={!disabled} />
          {!event && (
            <>
              <Field label="Private notes (optional)" value={notes} onChangeText={setNotes} editable={!disabled} multiline />
              <View className="gap-3 rounded-2xl border border-teal-900/10 bg-white p-4">
                <Text className="font-bold text-teal-950">Sticker photo (optional)</Text>
                <Text className="leading-5 text-slate-700">Crop to the sticker only. Anyone viewing your pass can open the vaccine photo. Keep personal details out of the frame.</Text>
                {photo && <Image source={{ uri: photo.uri }} className="h-48 w-full rounded-xl" resizeMode="contain" />}
                {photo === undefined && existing?.sticker_path && <Text>Sticker attached</Text>}
                <View className="flex-row flex-wrap gap-2">
                  <Button label="Camera" secondary icon={<Camera size={18} color="#115e59" />} disabled={disabled} onPress={() => choosePhoto(true)} />
                  <Button label="Gallery" secondary icon={<Images size={18} color="#115e59" />} disabled={disabled} onPress={() => choosePhoto(false)} />
                </View>
                {(photo || (photo === undefined && existing?.sticker_path)) && (
                  <Pressable accessibilityRole="button" disabled={disabled} className="min-h-11 justify-center" onPress={() => setPhoto(null)}>
                    <Text className="font-bold text-red-700">Remove sticker</Text>
                  </Pressable>
                )}
              </View>
            </>
          )}
          {!!error && <Text accessibilityRole="alert" className="text-red-700">{error}</Text>}
          <Button label={existing ? 'Save changes' : 'Save record'} busy={saving} disabled={disabled} onPress={save} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
