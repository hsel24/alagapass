import { useState } from 'react';
import { Text, View } from 'react-native';

import { displayDay, manilaToday } from '../lib/passport';
import { careSummary } from '../lib/wellness';
import type { HealthRecord } from '../types/database';
import { Button } from './ui';

export function CareSummary({ records, stale }: { records: HealthRecord[]; stale: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const today = manilaToday();
  const { dated, overdue, soon, undated } = careSummary(records, today);
  return (
    <View className={`gap-3 rounded-3xl border p-5 ${overdue ? 'border-red-200 bg-red-50' :
      soon ? 'border-amber-200 bg-amber-50' : 'border-teal-100 bg-teal-50'}`}>
      <Text accessibilityRole="header" className="text-xl font-bold text-teal-950">Upcoming &amp; Overdue Care</Text>
      {stale && <Text className="font-semibold text-amber-900">Based on the last synced passport</Text>}
      {!!dated.length && (
        <View className="flex-row flex-wrap gap-2">
          <Text className={`rounded-lg px-2 py-1 font-bold ${overdue ? 'bg-red-100 text-red-900' : 'bg-white text-slate-600'}`}>{overdue} overdue</Text>
          <Text className={`rounded-lg px-2 py-1 font-bold ${soon ? 'bg-amber-100 text-amber-950' : 'bg-white text-slate-600'}`}>{soon} due within 14 days</Text>
        </View>
      )}
      {(expanded ? dated : dated.slice(0, 3)).map(item => (
        <View key={item.id} className="flex-row flex-wrap items-center justify-between gap-1">
          <Text className="shrink font-semibold text-slate-900">{item.label}</Text>
          <Text className={item.status === 'OVERDUE' ? 'font-bold text-red-800' : 'font-semibold text-slate-700'}>
            {item.date === today ? 'Due today' : (item.date < today ? 'Overdue · ' : 'Due ') + displayDay(item.date)}
          </Text>
        </View>
      ))}
      {!dated.length && !undated && <Text className="text-slate-700">Add a due date or follow-up when logging care to see it here.</Text>}
      {undated > 0 && <Text className="text-slate-700">No due date on {undated} latest {undated === 1 ? 'record' : 'records'}.</Text>}
      {dated.length > 3 && <Button secondary label={expanded ? 'Show fewer dates' : `Show all ${dated.length} dates`}
        onPress={() => setExpanded(!expanded)} />}
    </View>
  );
}
