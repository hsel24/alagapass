import IdCard from 'lucide-react-native/icons/id-card';
import Pencil from 'lucide-react-native/icons/pencil';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { passportAvatar } from '../lib/recordMedia';
import type { Pet } from '../types/database';
import { Avatar } from './Avatar';
import { QuickPassModal } from './QuickPassModal';
import { Button } from './ui';

export function PetCard({ pet, onEdit, onOpen }: {
  pet: Pet;
  onEdit?: () => void;
  onOpen: () => void;
}) {
  const [show, setShow] = useState(false);

  return (
    <View className="mb-4 gap-4 rounded-3xl border border-stone-200 bg-white p-5">
      <View className="flex-row items-center gap-4">
        <Avatar uri={passportAvatar(pet)} species={pet.species} />
        <Pressable accessibilityRole="button" accessibilityLabel={`Open ${pet.name}’s passport`} onPress={onOpen}
          className="flex-1 items-start gap-1">
          <View className="rounded-full bg-teal-50 px-2.5 py-1">
            <Text className="text-xs font-semibold capitalize text-teal-800">{pet.species}</Text>
          </View>
          <Text className="text-2xl font-bold tracking-tight text-teal-950">{pet.name}</Text>
          {!!pet.breed && <Text className="text-sm text-slate-600">{pet.breed}</Text>}
        </Pressable>
        {onEdit && (
          <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${pet.name}`}
            className="self-start rounded-full bg-stone-100 p-3" hitSlop={5} onPress={onEdit}>
            <Pencil color="#115e59" size={18} />
          </Pressable>
        )}
      </View>
      <View className="flex-row flex-wrap gap-2">
        <View className="min-w-32 flex-1"><Button label="Passport" onPress={onOpen} /></View>
        <View className="min-w-36 flex-1">
          <Button secondary label="Show Pass" icon={<IdCard color="#115e59" size={18} />} onPress={() => setShow(true)} />
        </View>
      </View>
      {show && <QuickPassModal pet={pet} onClose={() => setShow(false)} />}
    </View>
  );
}
