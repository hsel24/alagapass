import ArrowRight from 'lucide-react-native/icons/arrow-right';
import BookHeart from 'lucide-react-native/icons/book-heart';
import Dog from 'lucide-react-native/icons/dog';
import IdCard from 'lucide-react-native/icons/id-card';
import MapPinned from 'lucide-react-native/icons/map-pinned';
import { useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';

import { cardShadow } from './ui';

// Public examples never read a passport, query the directory or request location.
const examples = [
  {
    title: 'Instant Quick-Pass', short: 'Pass', Icon: IdCard,
    tint: '#d9f4e9', ink: '#086556', heading: 'Luna’s Quick-Pass',
    detail: 'Show a guard or groomer the latest vaccine dates. Keep private notes to yourself.',
    lines: [['Anti-Rabies', 'Given 12 Jun 2026'], ['5-in-1', 'Given 18 Aug 2026']],
    note: 'Owner-entered dates · Venue rules apply',
  },
  {
    title: 'Offline vaccine passport', short: 'Vaccines', Icon: BookHeart,
    tint: '#ffefce', ink: '#914711', heading: 'Luna’s vaccine history',
    detail: 'Sync before you leave and check the next date from your vet’s card, even without a signal.',
    lines: [['5-in-1 sticker', 'Saved offline'], ['Next visit', '18 Aug 2027']],
    note: 'Saved copy · Reconnect to edit',
  },
  {
    title: 'Vet & spot radar', short: 'Radar', Icon: MapPinned,
    tint: '#ede7ff', ink: '#60419e', heading: 'Around Mandaluyong',
    detail: 'Find Metro Manila vets and pet-friendly spots. Check fees in ₱ and GCash where listed.',
    lines: [['24/7 vet · 1.2 km', '₱600 consult · GCash'], ['Pet café · 2 km', 'Carrier required']],
    note: 'Call first to confirm hours, availability and fees.',
  },
] as const;

export function FeaturePreview() {
  const [current, select] = useState<(typeof examples)[number]>(examples[0]);
  const { width } = useWindowDimensions();
  const split = width >= 800;
  const compact = width < 560;
  const SymbolIcon = current.Icon === MapPinned ? MapPinned : Dog;

  return (
    <View style={{ flexDirection: split ? 'row' : 'column', gap: split ? 40 : 16 }}>
      <View style={{ width: split ? '43%' : '100%' }} className="justify-center gap-4">
        <View className="gap-1">
          <Text className="text-xs font-extrabold uppercase tracking-widest text-teal-700">Interactive preview</Text>
          <Text accessibilityRole="header" className="text-3xl font-extrabold tracking-tight text-teal-950">Try it with Luna</Text>
        </View>
        <View className="gap-2" style={{ flexDirection: split ? 'column' : 'row' }}>
          {examples.map(example => {
            const { title, short, Icon, tint, ink } = example;
            const active = current === example;
            return (
              <Pressable key={title} accessibilityRole="button" accessibilityLabel={title}
                accessibilityState={{ selected: active }} aria-pressed={active} onPress={() => select(example)}
                style={[{ flexDirection: split ? 'row' : 'column', flex: split ? undefined : 1 }, active && cardShadow]}
                className={`items-center gap-2 rounded-2xl border px-2 py-3 active:opacity-75 ${active ? 'border-teal-700 bg-white' : 'border-stone-200 bg-stone-50'}`}>
                <View className="rounded-xl p-2" style={{ backgroundColor: tint }}><Icon color={ink} size={22} /></View>
                <Text className={`font-bold ${split ? 'ml-1 flex-1 text-lg' : 'text-center text-sm'} ${active ? 'text-teal-800' : 'text-slate-700'}`}>
                  {compact ? short : title}
                </Text>
                {split && (active ? <ArrowRight color="#0f766e" size={22} /> : <View className="w-6" />)}
              </Pressable>
            );
          })}
        </View>
      </View>
      <View accessibilityLiveRegion="polite" className="ap-preview justify-center rounded-3xl" style={{ backgroundColor: current.tint,
        padding: compact ? 14 : 30, flex: split ? 1 : undefined }}>
        <View key={current.title} className="ap-reveal gap-4">
          <View className="w-full max-w-lg self-center gap-4 rounded-3xl border border-white bg-white p-5" style={cardShadow}>
            <View className="flex-row flex-wrap items-center justify-between gap-2">
              <Text className="text-xs font-extrabold uppercase tracking-widest" style={{ color: current.ink }}>AlagaPass</Text>
              <Text className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-slate-600">Sample</Text>
            </View>
            <View className="flex-row items-center gap-3">
              <View className="rounded-2xl p-2.5" style={{ backgroundColor: current.tint }}><SymbolIcon color={current.ink} size={28} /></View>
              <Text className="flex-1 text-xl font-extrabold tracking-tight text-teal-950">{current.heading}</Text>
            </View>
            <View className="gap-3 border-y border-dashed border-stone-300 py-4">
              {current.lines.map(([label, value]) => (
                <View key={label} className={compact ? 'gap-1' : 'flex-row flex-wrap items-center justify-between gap-1'}>
                  <Text className="font-bold text-slate-800">{label}</Text>
                  <Text className="font-medium" style={{ color: current.ink }}>{value}</Text>
                </View>
              ))}
            </View>
            <Text className="text-sm text-slate-600">{current.note}</Text>
          </View>
          <Text className="max-w-lg self-center text-center text-base leading-6 text-teal-950">{current.detail}</Text>
        </View>
      </View>
    </View>
  );
}
