import Check from 'lucide-react-native/icons/check';
import X from 'lucide-react-native/icons/x';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Alert } from '../lib/alert';
import { changeList, presets, type ListAction } from '../lib/outings';
import type { Checklist } from '../types/database';
import { Button, Field } from './ui';

export function OutingChecklist({ list, locked, save }: {
  list: Checklist; locked: boolean; save: (changes: Checklist) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const items = [...presets, ...list.custom_items];
  const count = list.checked_items.length;

  async function apply(action: ListAction) {
    setError('');
    try {
      const next = changeList(list, action);
      if (await save(next) && action.type === 'add') setDraft('');
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Check your item.');
    }
  }

  function reset() {
    Alert.alert('Reset checklist?', 'Clear the checkmarks and keep your custom items for the next trip.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: () => void apply({ type: 'reset' }) },
    ]);
  }

  return (
    <View className="gap-4">
      <View className="gap-2 rounded-2xl bg-teal-50 p-4">
        <Text className="font-bold text-teal-900">{count} of {items.length} checked</Text>
        <View className="h-2 overflow-hidden rounded-full bg-teal-100">
          <View className="h-full rounded-full bg-teal-700" style={{ width: `${100 * count / items.length}%` }} />
        </View>
        <Text className="leading-5 text-slate-700">Check the passport and confirm this venue’s rules before leaving. These are your own reminders.</Text>
      </View>
      <View>
        {items.map(label => {
          const checked = list.checked_items.includes(label);
          return (
            <View key={label} className="flex-row items-center border-b border-stone-100">
              <Pressable accessibilityRole="checkbox" accessibilityState={{ checked, disabled: locked }} accessibilityLabel={label}
                disabled={locked} className="min-h-14 flex-1 flex-row items-center gap-3 py-2 active:opacity-70"
                onPress={() => apply({ type: 'toggle', label })}>
                <View className={`h-6 w-6 items-center justify-center rounded-lg border ${checked ? 'border-teal-700 bg-teal-700' : 'border-slate-400 bg-white'}`}>
                  {checked && <Check size={18} color="white" />}
                </View>
                <Text className={`flex-1 text-base font-semibold ${checked ? 'text-teal-700' : 'text-slate-800'}`}>{label}</Text>
              </Pressable>
              {list.custom_items.includes(label) && (
                <Pressable accessibilityRole="button" accessibilityLabel={'Remove ' + label} disabled={locked}
                  className="h-12 w-12 items-center justify-center" onPress={() => apply({ type: 'remove', label })}>
                  <X size={18} color="#b91c1c" />
                </Pressable>
              )}
            </View>
          );
        })}
      </View>
      <Field label="Custom item" value={draft} editable={!locked} onChangeText={setDraft}
        maxLength={80} placeholder="e.g. Mall pet pass" onSubmitEditing={() => apply({ type: 'add', label: draft })} />
      {!!error && <Text accessibilityRole="alert" className="text-red-800">{error}</Text>}
      <Button label="Add item" disabled={locked || !draft.trim()} onPress={() => apply({ type: 'add', label: draft })} />
      <Button label="Reset checklist" secondary disabled={locked || !count} onPress={reset} />
    </View>
  );
}
