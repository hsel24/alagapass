import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { manilaToday, validDay } from '../lib/passport';
import { parseUnits } from '../lib/wellness';
import { expenseCategories, type ExpenseCategory, type WellnessInput } from '../types/database';
import { DateField } from './DateField';
import { Button, Field, Heading, cardShadow } from './ui';

interface FormProps {
  kind: WellnessInput['kind'];
  saving: boolean;
  readOnly: boolean;
  onSave: (input: WellnessInput) => Promise<void>;
  onClose: () => void;
}

export function WellnessForm({ kind, saving, readOnly, onSave, onClose }: FormProps) {
  const [value, setValue] = useState('');
  const [day, setDay] = useState(() => manilaToday());
  const [category, setCategory] = useState<ExpenseCategory>('Vaccine/Vet');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const weight = kind === 'weight';

  async function submit() {
    const units = parseUnits(value, kind);
    if (!units) {
      setError(weight ? 'Enter a positive weight in kg with up to three decimals.' :
        'Enter a positive PHP amount with up to two decimals.');
      return;
    }
    if (!validDay(day) || day > manilaToday()) {
      setError('Use YYYY-MM-DD for today or an earlier date in Manila.');
      return;
    }
    setError('');
    try {
      await onSave(weight
        ? { kind: 'weight', logged_on: day, weight_g: units, amount_centavos: null, category: null, note: null }
        : { kind: 'expense', logged_on: day, weight_g: null, amount_centavos: units, category, note: note.trim() || null });
      onClose();
    } catch {
      setError('Could not confirm the save. Check your connection and history before trying again.');
    }
  }

  return (
    <Modal transparent animationType="fade" onRequestClose={() => { if (!saving) onClose(); }}>
      <SafeAreaView style={{ flex: 1, backgroundColor: 'rgba(4,47,46,0.55)' }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 16 }}>
            <View accessibilityViewIsModal style={cardShadow} className="w-full max-w-lg self-center gap-4 rounded-3xl bg-cream p-5">
              <Heading className="text-2xl text-ink">{weight ? 'Log weight' : 'Log expense'}</Heading>
              <Field label={weight ? 'Weight (kg)' : 'Amount (₱)'} keyboardType="decimal-pad"
                editable={!saving} placeholder={weight ? '8.25' : '450.00'} value={value} onChangeText={setValue} />
              <DateField label="Date (YYYY-MM-DD)" editable={!saving && !readOnly}
                value={day} onChangeText={next => { setDay(next); setError(''); }} />
              {!weight && (
                <>
                  <Text className="font-semibold text-slate-700">Category</Text>
                  <View className="flex-row flex-wrap gap-2">
                    {expenseCategories.map(item => (
                      <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: item === category }}
                        disabled={saving} onPress={() => setCategory(item)}
                        className={`min-h-11 justify-center rounded-xl px-3 active:opacity-75 ${item === category ? 'bg-teal-800' : 'bg-teal-50'}`}>
                        <Text className={item === category ? 'font-bold text-white' : 'font-semibold text-teal-900'}>{item}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <Field label="Note (optional)" editable={!saving} maxLength={240} placeholder="e.g. Annual checkup"
                    value={note} onChangeText={setNote} />
                  <Text className="text-sm text-slate-600">Notes are only available online.</Text>
                </>
              )}
              {readOnly && <Text accessibilityRole="alert" className="text-amber-900">Reconnect and sync before saving.</Text>}
              {!!error && <Text accessibilityRole="alert" className="text-red-800">{error}</Text>}
              <Button label={weight ? 'Save weight' : 'Save expense'} busy={saving} disabled={readOnly} onPress={submit} />
              <Button label="Cancel" secondary disabled={saving} onPress={onClose} />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}
