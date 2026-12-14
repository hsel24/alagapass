import CalendarDays from 'lucide-react-native/icons/calendar-days';
import BookHeart from 'lucide-react-native/icons/book-heart';
import IdCard from 'lucide-react-native/icons/id-card';
import Pencil from 'lucide-react-native/icons/pencil';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { displayDay, priorityVaccine } from '../lib/passport';
import { usePassport } from '../lib/records';
import { passportAvatar } from '../lib/recordMedia';
import type { Pet } from '../types/database';
import { Heading, cardShadow } from './ui';
import { Avatar } from './Avatar';
import { QuickPassModal } from './QuickPassModal';
import { VaccineBadge } from './VaccineBadge';

export function PetCard({ pet, onEdit, onOpen, wide }: {
  wide?: boolean;
  pet: Pet;
  onEdit?: () => void;
  onOpen: () => void;
}) {
  const { status, snapshot } = usePassport(pet.id);
  const vaccine = priorityVaccine(snapshot?.records ?? []);
  const [show, setShow] = useState(false);

  return (
    <View style={cardShadow} className={`ap-card mb-5 flex-1 gap-5 rounded-3xl border border-surface-line bg-surface p-5 lg:p-6 ${wide ? 'flex-row items-center' : ''}`}>
      <View className={`flex-row items-center gap-3 ${wide ? 'flex-1' : ''}`}>
        <Avatar uri={passportAvatar(pet)} species={pet.species} />
        <Pressable accessibilityRole="button" accessibilityLabel={`Open ${pet.name}’s passport`} onPress={onOpen}
          className="flex-1 items-start gap-1">
          <Heading className="text-2xl text-ink lg:text-3xl">{pet.name}</Heading>
          <View className="flex-row flex-wrap items-center gap-2">
            <Text className="rounded-full bg-mint-soft px-2.5 py-1 text-xs font-bold capitalize text-brand-dark">{pet.species}</Text>
            {!!pet.breed && <Text className="max-w-full text-sm text-ink-muted">{pet.breed}</Text>}
          </View>
        </Pressable>
        {onEdit && (
          <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${pet.name}`}
            className="min-h-11 min-w-11 items-center justify-center self-start rounded-full border border-surface-line bg-white p-3" hitSlop={5} onPress={onEdit}>
            <Pencil color="#115e59" size={18} />
          </Pressable>
        )}
      </View>
      <View className={`flex-row flex-wrap items-center justify-between gap-2 rounded-2xl bg-sage p-4 ${wide ? 'flex-1' : ''}`}>
        <View className="min-w-28 flex-1 gap-1">
          <View className="flex-row items-center gap-1.5">
            <CalendarDays size={15} color="#075449" />
            <Text className="text-xs font-bold uppercase tracking-wide text-brand-dark">Vaccines</Text>
          </View>
          {snapshot && status !== 'ready' && <Text className="text-xs font-bold text-amber-800">Saved copy</Text>}
          <Text className="text-base font-bold text-ink">{vaccine?.label ?? (snapshot ? 'No vaccines logged' :
            status === 'loading' ? 'Checking vaccines…' : 'Vaccine history unavailable')}</Text>
          {vaccine && <Text className="text-slate-600">{vaccine.next_due_on ?
            'Due ' + displayDay(vaccine.next_due_on) : 'Given ' + displayDay(vaccine.administered_on)}</Text>}
        </View>
        {vaccine && <VaccineBadge nextDueOn={vaccine.next_due_on} />}
      </View>
      <View className={`flex-row flex-wrap gap-2 ${wide ? 'w-[30%]' : 'mt-auto'}`}>
        <Pressable accessibilityRole="button" onPress={onOpen}
          className="min-w-28 flex-1 items-center gap-1 rounded-2xl border border-teal-800/15 bg-mint-soft py-3 active:bg-teal-100">
          <BookHeart color="#115e59" size={20} />
          <Text className="text-base font-bold text-teal-900">Passport</Text>
          <Text className="text-xs text-teal-800">View records</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Show Quick-Pass" onPress={() => setShow(true)}
          className="ap-pass min-w-28 flex-1 items-center gap-1 rounded-2xl bg-teal-deep py-3 active:bg-teal-900">
          <IdCard color="#fff" size={20} />
          <Text className="text-base font-bold text-white">Quick-Pass</Text>
          <Text className="text-xs text-white">Show Pass</Text>
        </Pressable>
      </View>
      {show && <QuickPassModal pet={pet} onClose={() => setShow(false)} />}
    </View>
  );
}
