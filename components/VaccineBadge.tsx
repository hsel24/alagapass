import { Text, View } from 'react-native';

import { dueStatus } from '../lib/passport';

const states = {
  ACTIVE: ['ACTIVE', 'bg-green-100', 'text-green-900'],
  DUE_SOON: ['DUE SOON', 'bg-amber-100', 'text-amber-950'],
  OVERDUE: ['OVERDUE', 'bg-red-100', 'text-red-900'],
  UNKNOWN: ['NO DUE DATE', 'bg-slate-100', 'text-slate-700'],
} as const;

export function VaccineBadge({ nextDueOn, today }: { nextDueOn: string | null; today?: string }) {
  const [label, background, foreground] = states[dueStatus(nextDueOn, today)];
  return (
    <View className={`self-start rounded-full px-3 py-1.5 ${background}`}>
      <Text className={`text-xs font-extrabold tracking-wide ${foreground}`}>{label}</Text>
    </View>
  );
}
