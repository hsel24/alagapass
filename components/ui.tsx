import { createContext, useContext, useState, type ReactNode } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, Text, TextInput, View, useWindowDimensions, type TextProps, type TextInputProps } from 'react-native';

import { md, lg } from '../lib/breakpoints.json';

export const DisplayFontReady = createContext(false);

export function Heading({ className, ...props }: TextProps) {
  const ready = useContext(DisplayFontReady);
  return <Text accessibilityRole="header" className={`${ready ? 'font-display' : 'font-black'} tracking-tight ${className ?? ''}`} {...props} />;
}

export const cardShadow = Platform.select({
  web: { boxShadow: '0 2px 4px rgba(11,52,52,.04), 0 12px 28px -10px rgba(11,52,52,.13)' },
  ios: { shadowColor: '#134e4a', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 8 },
  default: { elevation: 3, shadowColor: '#134e4a' },
});

export function PawStamp() {
  return (
    <View aria-hidden pointerEvents="none" className="absolute -right-5 -top-6 opacity-10"
      style={{ transform: [{ rotate: '18deg' }] }}>
      <Image source={require('../assets/favicon.png')} style={{ width: 140, height: 140 }} />
    </View>
  );
}

export function Eyebrow({ children, inverse = false }: { children: ReactNode; inverse?: boolean }) {
  return (
    <View className="flex-row items-center gap-2">
      <View className="h-1 w-5 rounded-full bg-accent-gold" />
      <Text className={`shrink text-xs font-extrabold uppercase tracking-widest ${inverse ? 'text-teal-100' : 'text-brand-dark'}`}>{children}</Text>
    </View>
  );
}

export const pageWidth = 1200;

export function layoutForWidth(width: number) {
  return { mobile: width < md, desktop: width >= lg };
}

export function useLayout() {
  const { width, height } = useWindowDimensions();
  const { mobile, desktop } = layoutForWidth(width);
  return { width, height, mobile, desktop, topNav: !mobile };
}

export function Brand({ inverse = false }: { inverse?: boolean }) {
  const ready = useContext(DisplayFontReady);
  const tint = inverse ? '#99f6e4' : '#087568';
  return (
    <View className="flex-row items-center gap-2">
      <Image source={require('../assets/favicon.png')} accessible={false} style={{ width: 36, height: 36 }} />
      <Text className={`text-xl tracking-tight md:text-2xl ${ready ? 'font-display' : 'font-black'} ${inverse ? 'text-white' : 'text-ink'}`}>
        Alaga<Text style={{ color: tint }}>Pass</Text>
      </Text>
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
      className={`min-h-12 flex-row items-center justify-center gap-2 rounded-2xl px-4 py-3 active:opacity-75 hover:opacity-95 ${secondary ? 'bg-mint-soft' : 'bg-brand'} ${disabled || busy ? 'opacity-50' : ''}`}>
      {busy ? <ActivityIndicator color={secondary ? '#115e59' : '#fff'} /> : icon}
      <Text className={`shrink text-center text-base font-bold ${secondary ? 'text-teal-800' : 'text-white'}`}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, trailing, variant = 'box', ...props }: TextInputProps & {
  label: string;
  trailing?: ReactNode;
  variant?: 'box' | 'underline';
}) {
  const underline = variant === 'underline';
  const [focused, setFocused] = useState(false);
  return (
    <View className={underline ? 'gap-0.5' : 'gap-2'}>
      <Text className={`text-sm font-semibold ${focused ? 'text-brand-dark' : 'text-ink-muted'}`}>{label}</Text>
      <View className={`flex-row items-center ${underline
        ? 'ap-underline border-b-2' : 'rounded-2xl border bg-white px-4'} ${focused
        ? 'border-brand' : underline ? 'border-[#a5b8b2]' : 'border-surface-line'}`}>
        <TextInput accessibilityLabel={label} placeholderTextColor="#64748b"
          className={`flex-1 bg-transparent py-3 text-base text-ink ${underline ? 'min-h-12' : 'min-h-14'}`} {...props}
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

function ListSkeleton({ places = false }: { places?: boolean }) {
  return (
    <View accessible accessibilityLabel={places ? 'Loading places' : 'Loading pets'} accessibilityState={{ busy: true }}
      className="ap-loading gap-5 lg:flex-row">
      {[0, 1].map(key => (
        <View key={key} className="gap-4 rounded-3xl border border-surface-line bg-surface p-5 lg:flex-1">
          {places ? <>
            <View className="flex-row justify-between">
              <View className="h-7 w-1/3 rounded-full bg-mint-soft" />
              <View className="h-7 w-16 rounded-full bg-stone-200" />
            </View>
            <View className="h-6 w-3/4 rounded-full bg-stone-200" />
            <View className="h-3 w-2/3 rounded-full bg-stone-100" />
          </> : (
            <View className="flex-row items-center gap-4">
              <View className="h-20 w-20 rounded-3xl bg-sand" />
              <View className="flex-1 gap-3">
                <View className="h-6 w-2/3 rounded-full bg-stone-200" />
                <View className="h-4 w-1/3 rounded-full bg-stone-100" />
              </View>
            </View>
          )}
          <View className={`rounded-2xl bg-surface-muted ${places ? 'h-28' : 'h-16'}`} />
          <View className="flex-row gap-2">
            {(places ? [1, 2, 3, 4] : [1, 2]).map(i => <View key={i} className="h-16 flex-1 rounded-2xl bg-mint-soft" />)}
          </View>
        </View>
      ))}
    </View>
  );
}

export function PetListSkeleton() {
  return <ListSkeleton />;
}

export function RadarListSkeleton() {
  return <ListSkeleton places />;
}

export function PassportSkeleton({ timeline = false }: { timeline?: boolean }) {
  return (
    <View accessible accessibilityLabel={timeline ? 'Loading timeline' : 'Loading profile'} accessibilityState={{ busy: true }} className="ap-loading gap-4">
      {!timeline && <View className="h-48 rounded-3xl bg-teal-100" />}
      {[1, 2].map(i => (
        <View key={i} className="gap-4 rounded-3xl bg-surface p-5">
          <View className="flex-row justify-between">
            <View className="h-5 w-1/3 rounded-full bg-stone-200" />
            <View className="h-6 w-24 rounded-full bg-mint-soft" />
          </View>
          <View className="h-3 w-1/2 rounded-full bg-stone-100" />
          <View className="h-3 w-2/3 rounded-full bg-stone-100" />
        </View>
      ))}
    </View>
  );
}

export function useCardGrid(multiple = true) {
  const { desktop, mobile } = useLayout();
  const wide = multiple && desktop;
  return {
    numColumns: wide ? 2 : 1,
    columnWrapperStyle: wide ? { justifyContent: 'space-between' as const } : undefined,
    contentContainerStyle: {
      padding: 20, paddingTop: desktop ? 32 : 20, paddingBottom: 36, width: '100%' as const,
      maxWidth: desktop ? pageWidth : mobile ? 680 : 760, alignSelf: 'center' as const,
    },
    cellStyle: { width: wide ? '49%' as const : '100%' as const },
  };
}
