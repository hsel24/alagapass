import Cat from 'lucide-react-native/icons/cat';
import Dog from 'lucide-react-native/icons/dog';
import IdCard from 'lucide-react-native/icons/id-card';
import PawPrint from 'lucide-react-native/icons/paw-print';
import Pencil from 'lucide-react-native/icons/pencil';
import X from 'lucide-react-native/icons/x';
import { useState } from 'react';
import { Image, Modal, Pressable, Text, View } from 'react-native';

import { avatarUrl } from '../lib/api/pets';
import type { Pet } from '../types/database';
import { Button } from './ui';

export function Avatar({ uri, species }: { uri?: string; species: string }) {
  const [failed, setFailed] = useState<string>();
  const Icon = species.toLowerCase() === 'cat' ? Cat : species.toLowerCase() === 'dog' ? Dog : PawPrint;
  return uri && failed !== uri
    ? <Image source={{ uri }} className="h-20 w-20 rounded-3xl" onError={() => setFailed(uri)} />
    : <View className="h-20 w-20 items-center justify-center rounded-3xl bg-amber-100">
        <Icon size={40} strokeWidth={1.7} color="#92400e" />
      </View>;
}

export function PetCard({ pet, onEdit, savedAt }: {
  pet: Pet;
  onEdit?: () => void;
  savedAt: string;
}) {
  const [show, setShow] = useState(false);
  const avatar = pet.avatar_path ? avatarUrl(pet.avatar_path) : undefined;

  return (
    <View className="mb-4 gap-4 rounded-3xl border border-stone-200 bg-white p-5">
      <View className="flex-row items-center gap-4">
        <Avatar uri={avatar} species={pet.species} />
        <View className="flex-1 items-start gap-1">
          <View className="rounded-full bg-teal-50 px-2.5 py-1">
            <Text className="text-xs font-semibold capitalize text-teal-800">{pet.species}</Text>
          </View>
          <Text className="text-2xl font-bold tracking-tight text-teal-950">{pet.name}</Text>
          {!!pet.breed && <Text className="text-sm text-slate-600">{pet.breed}</Text>}
        </View>
        {onEdit && (
          <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${pet.name}`}
            className="self-start rounded-full bg-stone-100 p-3" hitSlop={5} onPress={onEdit}>
            <Pencil color="#115e59" size={18} />
          </Pressable>
        )}
      </View>
      <Button secondary label="Show Pass" icon={<IdCard color="#115e59" size={20} />} onPress={() => setShow(true)} />
      <Modal visible={show} animationType="fade" transparent onRequestClose={() => setShow(false)}>
        <View className="flex-1 items-center justify-center bg-black/50 px-6">
          <View className="w-full max-w-md items-center gap-3 rounded-3xl bg-white p-6">
            <View className="w-full flex-row items-center justify-between">
              <Text className="font-bold text-teal-800">AlagaPass  /  Pet ID</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Close pass" hitSlop={10}
                className="rounded-full bg-stone-100 p-2" onPress={() => setShow(false)}>
                <X size={20} color="#134e4a" />
              </Pressable>
            </View>
            <Avatar uri={avatar} species={pet.species} />
            <Text accessibilityRole="header" className="text-center text-3xl font-bold text-teal-950">{pet.name}</Text>
            <Text className="text-base text-slate-700">{[pet.species, pet.breed].filter(Boolean).join(' · ')}</Text>
            <Text className="mt-2 text-center text-sm text-slate-600">Owner-entered profile · No vaccine proof included</Text>
            <Text className="text-xs text-slate-500">Saved {savedAt}</Text>
          </View>
        </View>
      </Modal>
    </View>
  );
}
