import IdCard from 'lucide-react-native/icons/id-card';
import LockKeyhole from 'lucide-react-native/icons/lock-keyhole';
import MapPinned from 'lucide-react-native/icons/map-pinned';
import Wallet from 'lucide-react-native/icons/wallet';
import { Text, View } from 'react-native';

import { Heading } from './ui';

const features = [
  {
    title: 'Instant Quick-Pass', Icon: IdCard, tint: 'bg-mint-soft', ink: '#075449',
    detail: 'Show vaccine dates at the mall gate or groomer while keeping notes and contact details private.',
    label: 'Gate & groomer', sample: 'Anti-Rabies', value: '12 Jun 2026',
  },
  {
    title: 'Offline vaccine passport', Icon: LockKeyhole, tint: 'bg-sand', ink: '#814309',
    detail: 'Crop a vaccine sticker and sync it while online. Open the encrypted copy even with no signal.',
    label: 'Sticker proof', sample: '5-in-1', value: 'Saved offline',
  },
  {
    title: 'Vet & spot radar', Icon: MapPinned, tint: 'bg-accent-peach', ink: '#913c29',
    detail: 'Find Metro Manila pet-friendly spots, 24/7 vet listings and GCash options. Call first to confirm.',
    label: 'Metro Manila', sample: '24/7 vet', value: '1.2 km · GCash',
  },
  {
    title: 'Weight & ₱ expense log', Icon: Wallet, tint: 'bg-indigo-50', ink: '#49458d',
    detail: 'Compare weigh-ins and track what you spend on food, vet visits and grooming each month.',
    label: 'Private care tracker', sample: '8.25 kg', value: '₱450 grooming',
  },
];

export function FeatureGrid() {
  return (
    <View className="gap-6">
      <Heading className="text-center text-3xl text-ink md:text-4xl">Built for Philippine Furparents</Heading>
      <View className="flex-row flex-wrap justify-between gap-y-4">
        {features.map(({ title, detail, Icon, label, sample, value, tint, ink }, index) => (
          <View key={title} className={`w-full gap-3 overflow-hidden rounded-3xl p-6 md:w-[49%] lg:p-8 ${tint} ${index === 0 || index === 3 ? 'lg:w-[56%]' : 'lg:w-[42%]'}`}>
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
