import PawPrint from 'lucide-react-native/icons/paw-print';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, Text, TextInput, View, useWindowDimensions, type TextInputProps } from 'react-native';

export const cardShadow = Platform.select({
  web: { boxShadow: '0 2px 4px rgba(19,78,74,.04), 0 10px 28px rgba(19,78,74,.07)' },
  ios: { shadowColor: '#134e4a', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 8 },
  default: { elevation: 3, shadowColor: '#134e4a' },
});

export const pageWidth = 1200;

export function useDesktopWeb() {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= 1024;
}

export function Brand() {
  return (
    <View className="flex-row items-center gap-2">
      <View style={{ transform: [{ rotate: '-14deg' }] }}>
        <PawPrint size={34} strokeWidth={1.7} color="#078572" fill="#078572" />
      </View>
      <Text className="text-2xl font-extrabold tracking-tight text-teal-950">Alaga<Text className="text-teal-700">Pass</Text></Text>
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
      onPress={onPress} style={!secondary && !disabled && !busy && cardShadow}
      className={`min-h-12 flex-row items-center justify-center gap-2 rounded-2xl px-4 py-3 active:opacity-75 hover:opacity-95 ${secondary ? 'bg-teal-50' : 'bg-teal-700'} ${disabled || busy ? 'opacity-50' : ''}`}>
      {busy ? <ActivityIndicator color={secondary ? '#115e59' : '#fff'} /> : icon}
      <Text className={`text-base font-bold ${secondary ? 'text-teal-800' : 'text-white'}`}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, trailing, ...props }: TextInputProps & { label: string; trailing?: ReactNode }) {
  const [focused, setFocused] = useState(false);
  return (
    <View className="gap-2">
      <Text className="font-semibold text-slate-700">{label}</Text>
      <View className={`min-h-14 flex-row items-center rounded-2xl border bg-white px-4 ${focused ? 'border-teal-700' : 'border-stone-200'}`}>
        <TextInput accessibilityLabel={label} placeholderTextColor="#78858c"
          className="min-h-14 flex-1 py-3 text-base text-slate-900" {...props}
          onFocus={event => { setFocused(true); props.onFocus?.(event); }}
          onBlur={event => { setFocused(false); props.onBlur?.(event); }} />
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
      disabled={disabled} className={`min-h-12 flex-1 items-center justify-center rounded-xl active:opacity-70 ${selected ? 'bg-white' : ''}`}>
      <Text className={`font-bold ${selected ? 'text-teal-800' : 'text-slate-600'}`}>{label}</Text>
    </Pressable>
  );
}


export function Skeleton({ label }: { label: string }) {
  return (
    <View accessible accessibilityLabel={label} accessibilityState={{ busy: true }}
      className="w-full max-w-xl self-center gap-4 rounded-3xl border border-stone-200 bg-white p-5">
      <View className="flex-row items-center gap-4">
        <View className="h-16 w-16 rounded-full bg-teal-50" />
        <View className="flex-1 gap-3">
          <View className="h-5 w-2/3 rounded-full bg-stone-200" />
          <View className="h-3 w-1/3 rounded-full bg-stone-100" />
        </View>
      </View>
      <View className="h-12 rounded-2xl bg-stone-100" />
    </View>
  );
}

export function useCardGrid(multiple = true) {
  const { width } = useWindowDimensions();
  const wide = multiple && width >= 860;
  const desktop = useDesktopWeb();
  return {
    numColumns: wide ? 2 : 1,
    columnWrapperStyle: wide ? { justifyContent: 'space-between' as const } : undefined,
    contentContainerStyle: {
      padding: 20, paddingTop: desktop ? 32 : 20, paddingBottom: 36, width: '100%' as const,
      maxWidth: wide || desktop ? pageWidth : 680, alignSelf: 'center' as const,
    },
    cellStyle: { width: wide ? '49%' as const : '100%' as const },
  };
}
