import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import ImagePlus from 'lucide-react-native/icons/image-plus';
import X from 'lucide-react-native/icons/x';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Alert } from '../../lib/alert';
import { sage } from '../../lib/surfaces.json';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '../../components/Avatar';
import { DateField } from '../../components/DateField';
import { Button, Choice, Field, Heading, Skeleton } from '../../components/ui';
import { avatarUrl } from '../../lib/api/pets';
import { usePets } from '../../lib/pets';
import { defaultBreed, validBirthDate } from '../../lib/profile';
import type { Pet } from '../../types/database';

export default function PetScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { snapshot, status } = usePets();
  const pet = snapshot?.pets.find(row => row.id === id);
  const router = useRouter();
  const close = () => router.canGoBack() ? router.back() : router.replace('/');

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: sage }}>
      {id && !pet ? (
        <View className="w-full max-w-lg flex-1 justify-center gap-4 self-center px-6">
          {status === 'loading' ? <Skeleton label="Loading profile" /> :
            <Text className="text-center text-lg font-semibold text-teal-950">Pet profile unavailable.</Text>}
          <Button label="Back to pets" onPress={close} />
        </View>
      ) : <PetForm key={id} pet={pet} close={close} />}
    </SafeAreaView>
  );
}

function PetForm({ pet, close }: { pet?: Pet; close: () => void }) {
  const { savePet, deletePet, saving, readOnly } = usePets();
  const [name, setName] = useState(pet?.name ?? '');
  const [species, setSpecies] = useState(pet?.species ?? 'Dog');
  const [breed, setBreed] = useState(pet ? pet.breed ?? '' : defaultBreed('Dog'));
  const [birth, setBirth] = useState(pet?.birth_date ?? '');
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset>();
  const [path, setPath] = useState(pet?.avatar_path ?? null);
  const [error, setError] = useState('');
  const disabled = saving || readOnly;

  function chooseSpecies(next: string) {
    if (species.toLowerCase() === next.toLowerCase()) return;
    setSpecies(next);
    setBreed(defaultBreed(next));
  }

  async function pickPhoto() {
    setError('');
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.75,
      });
      if (!result.canceled) setPhoto(result.assets[0]);
    } catch {
      setError('Could not open the photo library. Check photo permissions and try again.');
    }
  }

  async function save() {
    setError('');
    if (!name.trim() || !species.trim()) {
      setError('Enter a pet name and species.');
      return;
    }
    if (!validBirthDate(birth.trim())) {
      setError('Use a valid birth date in YYYY-MM-DD format, up to today.');
      return;
    }
    try {
      await savePet(pet, {
        name: name.trim(), species: species.trim(), breed: breed.trim() || null,
        birth_date: birth.trim() || null, avatar_path: path,
      }, photo);
      close();
    } catch (err) {
      setError(err instanceof Error && err.message.startsWith('Choose a JPG')
        ? err.message : 'Could not save this pet. Check your connection and try again.');
    }
  }

  function confirmDelete() {
    if (!pet) return;
    Alert.alert(`Delete ${pet.name}?`, 'This permanently deletes the profile and all its health records.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await deletePet(pet);
            close();
          } catch {
            setError('Could not delete this pet. Check your connection and try again.');
          }
        },
      },
    ]);
  }

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView className="ap-canvas" keyboardShouldPersistTaps="handled">
        <View className="w-full max-w-xl ap-reveal self-center gap-5 px-5 py-5 md:my-8 md:rounded-3xl md:border md:border-surface-line md:bg-white md:p-8">
          <View className="flex-row items-center justify-between">
            <Heading className="text-3xl text-ink">
              {pet ? 'Edit pet' : 'Add pet'}
            </Heading>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" disabled={saving}
              className="rounded-full bg-stone-200 p-3" onPress={close}>
              <X size={21} color="#134e4a" />
            </Pressable>
          </View>
          {readOnly && <Text className="text-amber-900">Read only. Reconnect and refresh your pets to make changes.</Text>}
          <View className="gap-3 rounded-3xl border border-teal-900/10 bg-teal-50 p-4">
            <View className="flex-row items-center gap-4">
              <Avatar species={species} uri={photo?.uri ?? (path ? avatarUrl(path) : undefined)} />
              <View className="flex-1">
                <Pressable accessibilityRole="button" disabled={disabled} onPress={pickPhoto}
                  className="min-h-11 flex-row items-center gap-2">
                  <ImagePlus color="#0f766e" size={20} />
                  <Text className="font-bold text-teal-800">{photo || path ? 'Change photo' : 'Add photo'}</Text>
                </Pressable>
                {!!(photo || path) && (
                  <Pressable accessibilityRole="button" disabled={disabled} className="min-h-11 justify-center"
                    onPress={() => { setPhoto(undefined); setPath(null); }}>
                    <Text className="font-medium text-red-700">Remove photo</Text>
                  </Pressable>
                )}
              </View>
            </View>
            <Text className="text-sm leading-5 text-teal-900">
              Optional. Saving uploads a public photo that anyone with its link can view. Use only a pet photo.
            </Text>
          </View>
          <Field label="Pet name" placeholder="Luna" value={name} onChangeText={setName} editable={!disabled} />
          <View className="gap-2">
            <Text className="font-semibold text-slate-700">Species</Text>
            <View className="flex-row rounded-2xl bg-stone-200 p-1">
              {['Dog', 'Cat', 'Other'].map(item => (
                <Choice key={item} label={item} disabled={disabled} onPress={() => chooseSpecies(item)}
                  selected={item === 'Other' ? !defaultBreed(species) : species.toLowerCase() === item.toLowerCase()} />
              ))}
            </View>
          </View>
          <Field label="Breed (optional)" value={breed} onChangeText={setBreed} editable={!disabled} />
          <DateField label="Birth date (optional)" value={birth}
            onChangeText={value => { setBirth(value); setError(''); }} editable={!disabled} />
          {!!error && <Text accessibilityRole="alert" className="text-red-700">{error}</Text>}
          <Button label={pet ? 'Save changes' : 'Save pet'} onPress={save} busy={saving} disabled={disabled} />
          {pet && (
            <Pressable accessibilityRole="button" disabled={disabled} onPress={confirmDelete} className="items-center py-4">
              <Text className="font-bold text-red-700">Delete pet</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
