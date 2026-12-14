import Lightbulb from 'lucide-react-native/icons/lightbulb';
import { Text, View } from 'react-native';

import { PetIllustration } from './Welcome';
import { Heading, cardShadow } from './ui';

export function FurparentTip({ firstPet }: { firstPet: boolean }) {
  return (
    <View className="grow flex-row items-center gap-3 rounded-3xl border border-amber-200/60 bg-cream p-5">
      <View className="flex-1 gap-2">
        <View className="flex-row items-center gap-1.5">
          <Lightbulb size={17} color="#92400e" />
          <Text className="shrink text-xs font-extrabold uppercase tracking-widest text-amber-900">Furparent tip</Text>
        </View>
        <Heading className="text-xl text-ink">{firstPet ? 'Have a booklet handy?' : 'Heading out?'}</Heading>
        <Text className="leading-5 text-ink-muted">
          {firstPet ? 'Copy dates exactly as recorded. Crop sticker photos to keep personal details out of view.'
            : 'Check for “Saved offline” beside each sticker in Quick-Pass. Stay signed in on this device.'}
        </Text>
      </View>
      <View className="w-[32%] md:w-[38%]"><PetIllustration /></View>
    </View>
  );
}

const steps = [
  ['Add a pet', 'Start with their name and species.'],
  ['Log a record', 'Open the passport and add a vaccine date.'],
  ['Try Quick-Pass', 'Review the dates before your first outing.'],
];

export function PassportSetup({ stale }: { stale: boolean }) {
  return (
    <View style={cardShadow} className="mb-5 gap-5 rounded-3xl border border-surface-line bg-surface p-5 lg:p-8">
      <Heading className="text-2xl text-ink">Meet your pet’s new passport</Heading>
      {stale ? <Text className="text-base text-ink-muted">Reconnect to add a pet.</Text> : (
        <View className="gap-5 lg:flex-row">
          {steps.map(([title, detail], i) => (
            <View key={title} className="flex-row items-start gap-3 lg:flex-1">
              <View className="h-9 w-9 items-center justify-center rounded-full bg-mint-soft">
                <Text className="font-bold text-brand-dark">{i + 1}</Text>
              </View>
              <View className="flex-1 gap-1">
                <Text className="text-base font-bold text-ink">{title}</Text>
                <Text className="leading-5 text-ink-muted">{detail}</Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
