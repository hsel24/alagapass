import { Text, View } from 'react-native';

import { displayDay, dueStatus } from '../lib/passport';
import type { HealthRecord } from '../types/database';

const reminder = {
  ACTIVE: { title: 'Follow-up', style: 'bg-teal-50 text-teal-900' },
  DUE_SOON: { title: 'Follow-up due soon', style: 'bg-amber-100 text-amber-950' },
  OVERDUE: { title: 'Follow-up overdue', style: 'bg-red-100 text-red-900' },
  UNKNOWN: { title: 'No follow-up scheduled', style: 'bg-stone-100 text-slate-700' },
};

export function EventSummary({ row }: { row: HealthRecord }) {
  const status = reminder[dueStatus(row.next_due_on)];
  return (
    <View className="gap-2">
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <Text className="font-semibold text-slate-600">{row.category === 'incident' ? 'Incident' : 'Visit'} · {displayDay(row.administered_on)}</Text>
        <Text className={`rounded-xl px-3 py-1.5 text-sm font-bold ${status.style}`}>
          {status.title}{row.next_due_on ? ' · ' + displayDay(row.next_due_on) : ''}
        </Text>
      </View>
      <Text className="text-xl font-bold text-teal-950">{row.label}</Text>
    </View>
  );
}
