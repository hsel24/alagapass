import HeartPulse from 'lucide-react-native/icons/heart-pulse';
import IdCard from 'lucide-react-native/icons/id-card';
import LockKeyhole from 'lucide-react-native/icons/lock-keyhole';
import MapPinned from 'lucide-react-native/icons/map-pinned';
import NotebookPen from 'lucide-react-native/icons/notebook-pen';
import Wallet from 'lucide-react-native/icons/wallet';
import Check from 'lucide-react-native/icons/check';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Heading, cardShadow } from './ui';

const scenarios = [
  {
    title: 'Instant Quick-Pass', Icon: IdCard, tint: 'bg-mint-soft', ink: '#075449',
    detail: 'At the mall or groomer, open your pet’s latest vaccine dates. Show the sticker only if asked.',
    label: 'At the gate', sample: 'Anti-Rabies', value: '12 Jun 2026',
  },
  {
    title: 'Bites, scratches & clinic visits', Icon: NotebookPen, tint: 'bg-sand', ink: '#814309',
    detail: 'Log what happened and when. Add the clinic’s follow-up date to your private timeline.',
    label: 'After a visit', sample: 'Vet visit', value: 'Follow-up · 19 Jun',
  },
  {
    title: 'Weight & ₱ expense log', Icon: Wallet, tint: 'bg-indigo-50', ink: '#49458d',
    detail: 'Compare weigh-ins and see how food, clinic visits and grooming add up each month.',
    label: 'At home', sample: '8.25 kg', value: '₱450 grooming',
  },
  {
    title: 'Lost-pet emergency card', Icon: HeartPulse, tint: 'bg-accent-peach', ink: '#913c29',
    detail: 'If your pet goes missing, preview their markings and emergency contact before copying the details to share. These stay off Quick-Pass.',
    label: 'In an emergency', sample: 'Markings', value: 'White left paw',
  },
];

export function FeatureGrid() {
  return (
    <View className="gap-7">
      <View className="items-center gap-3">
        <Text className="text-xs font-extrabold uppercase tracking-widest text-brand-dark">Everyday care</Text>
        <Heading className="text-center text-3xl text-ink md:text-4xl">Built for Philippine Furparents</Heading>
      </View>
      <View className="flex-row flex-wrap justify-between gap-y-4">
        {scenarios.map(({ title, detail, Icon, label, sample, value, tint, ink }, index) => (
          <View key={title} style={cardShadow} className={`ap-paper w-full gap-3 rounded-3xl p-6 md:w-[49%] lg:p-8 ${tint} ${index === 0 || index === 3 ? 'lg:w-[54%]' : 'lg:w-[44%]'}`}>
            <View className="flex-row items-center gap-3">
              <View className="rounded-2xl bg-white/80 p-3"><Icon color={ink} size={24} /></View>
              <Text style={{ color: ink }} className="flex-1 text-xs font-extrabold uppercase tracking-widest">{label}</Text>
            </View>
            <Heading className="text-2xl text-ink lg:text-3xl">{title}</Heading>
            <Text className="mb-3 max-w-lg text-base leading-6 text-ink-muted">{detail}</Text>
            <View className="mt-auto flex-row flex-wrap items-center justify-between gap-2 rounded-2xl border border-white bg-white/70 px-4 py-3">
              <Text className="font-bold text-ink">{sample}</Text>
              <Text style={{ color: ink }} className="font-bold">{value}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const checks = ['Sync records', 'Check venue rules', 'Pack the booklet'];

export function OutingGuide() {
  const [done, setDone] = useState<string[]>([]);
  return (
    <View className="ap-editorial mt-12 gap-8 rounded-[32px] bg-teal-950 p-6 md:flex-row md:items-center md:p-9 lg:mt-20 lg:p-12">
      <View className="gap-4 md:flex-1">
        <Text className="text-xs font-extrabold uppercase tracking-widest text-teal-200">On the road · Metro Manila</Text>
        <Heading className="text-3xl text-white lg:text-4xl">Before you grab the leash</Heading>
        <Text className="max-w-md text-base leading-6 text-teal-50">
          A weak signal at the entrance can make a simple check stressful. Get your records ready at home and check where you’re headed.
        </Text>
        <View className="gap-1">
          <Text accessibilityLiveRegion="polite" className="mb-1 text-sm font-bold text-teal-100">
            Try the checklist · {done.length} of {checks.length} done
          </Text>
          {checks.map(item => {
            const checked = done.includes(item);
            return (
              <Pressable key={item} accessibilityRole="checkbox" accessibilityState={{ checked }}
                onPress={() => setDone(items => items.includes(item) ? items.filter(x => x !== item) : [...items, item])}
                className="min-h-11 flex-row items-center gap-3 rounded-xl bg-white/10 px-3 active:bg-white/20">
                <View className={`h-5 w-5 items-center justify-center rounded-md border ${checked ? 'border-accent-gold bg-accent-gold' : 'border-white/70'}`}>
                  {checked && <Check size={16} strokeWidth={3} color="#073c39" />}
                </View>
                <Text className="flex-1 font-semibold text-white">{item}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View className="gap-5 rounded-3xl border border-white/20 bg-teal-950/60 p-5 md:flex-1 lg:p-7">
        <View className="flex-row gap-3">
          <LockKeyhole size={23} color="#99f6e4" />
          <View className="flex-1 gap-2">
            <Heading className="text-xl text-white">Offline vaccine passport</Heading>
            <Text className="leading-5 text-teal-50">Sync online and look for “Saved offline” beside each encrypted sticker. Stay signed in on this device.</Text>
          </View>
        </View>
        <View className="h-px bg-white/20" />
        <View className="flex-row gap-3">
          <MapPinned size={23} color="#ffda85" />
          <View className="flex-1 gap-2">
            <Heading className="text-xl text-white">Vet &amp; spot radar</Heading>
            <Text className="leading-5 text-teal-50">Find pet-friendly spots, 24/7 vet listings and GCash options. Call first to confirm intake, fees or venue rules.</Text>
          </View>
        </View>
      </View>
    </View>
  );
}
