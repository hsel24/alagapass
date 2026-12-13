import PawPrint from 'lucide-react-native/icons/paw-print';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';

export function Brand() {
  return (
    <View className="flex-row items-center gap-2">
      <View className="rounded-2xl bg-teal-700 p-2.5">
        <PawPrint size={24} color="#fff" />
      </View>
      <Text className="text-2xl font-extrabold tracking-tight text-teal-950">AlagaPass</Text>
    </View>
  );
}

export function Button({ label, onPress, disabled, busy, icon, secondary }: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  icon?: ReactNode;
  secondary?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled || busy}
      onPress={onPress}
      className={`min-h-12 flex-row items-center justify-center gap-2 rounded-2xl px-4 py-3 active:opacity-75 ${secondary ? 'bg-teal-50' : 'bg-teal-700'} ${disabled || busy ? 'opacity-50' : ''}`}>
      {busy ? <ActivityIndicator color={secondary ? '#115e59' : '#fff'} /> : icon}
      <Text className={`text-base font-bold ${secondary ? 'text-teal-800' : 'text-white'}`}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, trailing, ...props }: TextInputProps & { label: string; trailing?: ReactNode }) {
  return (
    <View className="gap-2">
      <Text className="font-semibold text-slate-700">{label}</Text>
      <View className="min-h-14 flex-row items-center rounded-2xl border border-stone-200 bg-white px-4">
        <TextInput accessibilityLabel={label} placeholderTextColor="#78858c"
          className="min-h-14 flex-1 py-3 text-base text-slate-900" {...props} />
        {trailing}
      </View>
    </View>
  );
}

export function Choice({ label, selected, onPress, disabled }: {
  label: string; selected: boolean; onPress: () => void; disabled?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
      disabled={disabled} className={`min-h-12 flex-1 items-center justify-center rounded-xl ${selected ? 'bg-white' : ''}`}>
      <Text className={`font-bold ${selected ? 'text-teal-800' : 'text-slate-600'}`}>{label}</Text>
    </Pressable>
  );
}
