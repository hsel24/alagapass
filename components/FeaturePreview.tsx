import Dog from 'lucide-react-native/icons/dog';
import IdCard from 'lucide-react-native/icons/id-card';
import MapPinned from 'lucide-react-native/icons/map-pinned';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import WifiOff from 'lucide-react-native/icons/wifi-off';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { PawStamp, cardShadow } from './ui';

// Public examples never read a passport, query the directory or request location.
const examples = [
  {
    title: 'Instant Quick-Pass', short: 'Quick-Pass', Icon: IdCard, Portrait: Dog, tone: 'ap-pass bg-teal-950',
    context: 'At the mall gate', heading: 'Luna’s Quick-Pass',
    label: 'Anti-Rabies', value: 'Given 12 Jun 2026',
    note: 'Owner-entered dates · Venue rules apply',
  },
  {
    title: 'Offline vaccine passport', short: 'Sticker', Icon: WifiOff, Portrait: ShieldCheck, tone: 'bg-indigo-950',
    context: 'Offline sticker proof', heading: 'Luna’s vaccine history',
    label: '5-in-1 sticker', value: 'Saved offline',
    note: 'Encrypted on this device · Reconnect to edit',
  },
  {
    title: 'Vet & spot radar', short: 'Radar', Icon: MapPinned, Portrait: MapPinned, tone: 'ap-editorial bg-teal-deep',
    context: 'Metro Manila · Vet radar', heading: 'Around Mandaluyong',
    label: '24/7 vet · 1.2 km', value: '₱600 consult · GCash',
    note: 'Call first to confirm availability and fees.',
  },
] as const;

export function FeaturePreview() {
  const [current, select] = useState<(typeof examples)[number]>(examples[0]);
  const { Portrait } = current;
  return (
    <View style={cardShadow} className="w-full max-w-md self-center rounded-3xl border border-white bg-white p-1.5">
      <View accessibilityLiveRegion="polite" className={`overflow-hidden rounded-[19px] p-4 ${current.tone}`}>
        <PawStamp />
        <View key={current.title} className="ap-reveal gap-3">
          <View className="flex-row items-center gap-2 md:gap-3">
            <View className="rounded-2xl bg-sand p-2"><Portrait size={26} color="#075449" /></View>
            <View className="flex-1">
              <Text className="text-xs font-bold text-teal-100">{current.context}</Text>
              <Text className="text-base font-extrabold tracking-tight text-white md:text-lg">{current.heading}</Text>
            </View>
            <Text className="rounded-full bg-white/15 px-2 py-1 text-xs font-semibold text-white">Sample</Text>
          </View>
          <View className="flex-row flex-wrap items-center justify-between gap-1 border-t border-dashed border-white/40 pt-3">
            <Text className="font-bold text-white">{current.label}</Text>
            <Text className="font-semibold text-teal-100">{current.value}</Text>
          </View>
          <Text className="text-xs text-teal-100">{current.note}</Text>
        </View>
      </View>
      <View className="mt-1.5 flex-row gap-1">
        {examples.map(example => {
          const active = current === example;
          const { title, short, Icon } = example;
          return (
            <Pressable key={title} accessibilityRole="button" accessibilityLabel={title}
              accessibilityHint={example.context} accessibilityState={{ selected: active }} aria-pressed={active}
              onPress={() => select(example)}
              className={`ap-choice min-h-12 flex-1 flex-row flex-wrap items-center justify-center gap-1 rounded-2xl py-2 ${active ? 'bg-mint-soft' : 'hover:bg-surface-muted'}`}>
              <Icon color={active ? '#075449' : '#475d62'} size={17} />
              <Text className={`text-sm font-bold ${active ? 'text-brand-dark' : 'text-ink-muted'}`}>{short}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
