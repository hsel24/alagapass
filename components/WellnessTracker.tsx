import Plus from 'lucide-react-native/icons/plus';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Alert } from '../lib/alert';
import type { PetCache } from '../lib/cache';
import { displayDay, displaySync } from '../lib/passport';
import { useWellness } from '../lib/useWellness';
import { displayKg, displayPHP, wellnessSummary } from '../lib/wellness';
import type { WellnessEntry } from '../types/database';
import { Button, Choice, Skeleton, cardShadow } from './ui';
import { WellnessForm } from './WellnessForm';

function entryValue(row: WellnessEntry) {
  return row.kind === 'weight' ? displayKg(row.weight_g) : displayPHP(row.amount_centavos);
}

export function WellnessTracker({ cache, petId }: { cache: PetCache; petId: string }) {
  const { snapshot, status, warning, offline, readOnly, saving, retry, add, remove } = useWellness(cache, petId);
  const [kind, setKind] = useState<WellnessEntry['kind']>('weight');
  const [open, setOpen] = useState(false);
  const [limit, setLimit] = useState(3);
  const { weights, latest, change, expenses, monthly, total } = wellnessSummary(snapshot?.entries ?? []);
  const weight = kind === 'weight';
  const history = weight ? weights : expenses;
  const stale = offline || status === 'failed';

  function confirmRemoval(row: WellnessEntry) {
    Alert.alert('Delete this entry?', `Remove ${entryValue(row)} from ${displayDay(row.logged_on)}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => {
        void remove(row.id).catch(() => Alert.alert('Could not confirm deletion', 'Refresh the tracker and check your history.'));
      } },
    ]);
  }

  return (
    <View style={cardShadow} className="gap-4 rounded-3xl border border-teal-900/10 bg-white p-5">
      <Text accessibilityRole="header" className="text-xl font-bold text-teal-950">Weight &amp; Care Tracker</Text>
      {stale && (
        <Text accessibilityRole="alert" className="rounded-xl bg-amber-50 p-3 text-amber-950">
          {offline ? 'Offline' : 'Tracker sync failed'} · Read only. {snapshot
            ? 'Last synced ' + displaySync(snapshot.savedAt) + '. Notes require a connection.'
            : 'Connect and sync to see this pet’s logs.'}
        </Text>
      )}
      {!stale && status === 'loading' && (snapshot
        ? <Text className="text-slate-600">Refreshing saved history…</Text>
        : <Skeleton label="Loading wellness history" />)}
      {warning && <Text accessibilityRole="alert" className="text-amber-900">Could not update the offline log. Check device storage.</Text>}
      {(stale || warning) && <Button label="Refresh tracker" secondary onPress={retry} disabled={saving} />}
      {snapshot && (
        <>
          <View className="flex-row flex-wrap gap-3">
            <View style={{ flexGrow: 1, flexBasis: 190 }} className="gap-1 rounded-2xl bg-teal-50 p-4">
              <Text className="font-semibold text-teal-800">Latest weight</Text>
              <Text className="text-2xl font-bold text-teal-950">{latest ? displayKg(latest.weight_g) : '—'}</Text>
              <Text className="text-sm text-slate-600">{latest ? displayDay(latest.logged_on) : 'No weigh-ins yet'}</Text>
              {change !== null && <Text className="font-medium text-teal-800">{change === 0 ? 'Same as last time' :
                (change > 0 ? '+' : '') + displayKg(change) + ' since last time'}</Text>}
            </View>
            <View style={{ flexGrow: 1, flexBasis: 190 }} className="gap-1 rounded-2xl bg-cream p-4">
              <Text className="font-semibold text-amber-900">Spent this month</Text>
              <Text className="text-2xl font-bold text-teal-950">{displayPHP(monthly)}</Text>
              <Text className="text-sm text-slate-700">All time · {displayPHP(total)}</Text>
            </View>
          </View>
          <View className="flex-row rounded-2xl bg-stone-100 p-1">
            <Choice label="Weight history" selected={weight} onPress={() => { setKind('weight'); setLimit(3); }} />
            <Choice label="Expense log" selected={!weight} onPress={() => { setKind('expense'); setLimit(3); }} />
          </View>
          {!history.length && <Text className="text-slate-600">{weight
            ? 'Log a weight to start tracking changes.' : 'Add a care expense to start tracking spending.'}</Text>}
          {history.slice(0, limit).map(row => (
            <View key={row.id} className="flex-row items-center gap-2 border-b border-stone-100 pb-2">
              <View className="flex-1 gap-1">
                <View className="flex-row flex-wrap items-center justify-between gap-1">
                  <Text className="font-semibold text-slate-700">{displayDay(row.logged_on)}</Text>
                  <Text className="text-base font-bold text-teal-950">{entryValue(row)}</Text>
                </View>
                {row.category && <Text className="font-semibold text-teal-800">{row.category}</Text>}
                {status === 'ready' && !offline && !!row.note && <Text className="text-slate-600">{row.note}</Text>}
              </View>
              {!readOnly && (
                <Pressable accessibilityRole="button" disabled={saving} className="min-h-11 justify-center px-2 active:opacity-75"
                  accessibilityLabel={`Delete ${kind} of ${entryValue(row)} on ${displayDay(row.logged_on)}`} onPress={() => confirmRemoval(row)}>
                  <Text className="font-semibold text-red-700">Delete</Text>
                </Pressable>
              )}
            </View>
          ))}
          {history.length > 3 && <Button secondary label={limit < history.length ? 'Show older entries' : 'Show fewer entries'}
            onPress={() => setLimit(limit < history.length ? limit + 10 : 3)} />}
          <Button label={weight ? 'Log weight' : 'Log expense'} disabled={readOnly || saving}
            icon={<Plus color="#fff" size={18} />} onPress={() => setOpen(true)} />
          {open && <WellnessForm kind={kind} readOnly={readOnly} saving={saving} onClose={() => setOpen(false)} onSave={add} />}
        </>
      )}
    </View>
  );
}
