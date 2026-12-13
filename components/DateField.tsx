import CalendarDays from 'lucide-react-native/icons/calendar-days';
import { Pressable, Text, View } from 'react-native';

import { manilaToday, manilaYesterday, oneYearFrom } from '../lib/passport';
import { Field } from './ui';

type Props = {
  label: string;
  value: string;
  onChangeText: (day: string) => void;
  editable: boolean;
  given?: string;
  followUp?: boolean;
};

export function DateField({ given, followUp, ...field }: Props) {
  const anniversary = given && given <= manilaToday() ? oneYearFrom(given) : null;

  function chip(title: string, day: () => string | null, unavailable = false) {
    const disabled = !field.editable || unavailable;
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={`${field.label}, ${title}`}
        disabled={disabled} onPress={() => {
          const next = day();
          if (next) field.onChangeText(next);
        }}
        className={`min-h-11 justify-center rounded-full border border-surface-line bg-white px-3 active:bg-mint-soft ${disabled ? 'opacity-50' : ''}`}>
        <Text className="font-bold text-brand-dark">{title}</Text>
      </Pressable>
    );
  }

  return (
    <View className="gap-2">
      <Field {...field} autoCorrect={false} placeholder="YYYY-MM-DD" maxLength={10}
        trailing={<CalendarDays size={19} color="#64748b" />} />
      <View className="flex-row flex-wrap gap-2">
        {chip('Today', manilaToday)}
        {chip('Yesterday', manilaYesterday)}
        {given !== undefined && chip(followUp ? '+1 yr from event' : '+1 yr from given', () => anniversary, !anniversary)}
      </View>
      {given !== undefined && !followUp && (
        <Text className="text-sm leading-5 text-ink-muted">Use the date on your clinic record. Leave blank if none was given.</Text>
      )}
    </View>
  );
}
