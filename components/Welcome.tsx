import { Nunito_900Black } from '@expo-google-fonts/nunito/900Black';
import { useFonts } from 'expo-font';
import { useNetworkState } from 'expo-network';
import { useRouter } from 'expo-router';
import ArrowRight from 'lucide-react-native/icons/arrow-right';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import IdCard from 'lucide-react-native/icons/id-card';
import MapPinned from 'lucide-react-native/icons/map-pinned';
import Sun from 'lucide-react-native/icons/sun';
import { useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { FeaturePreview } from './FeaturePreview';
import { Brand, cardShadow, pageWidth } from './ui';

const steps = [
  { title: 'After the vet visit', Icon: CalendarDays, tint: '#fff0d5', ink: '#92400e',
    detail: 'Add your pet, copy the next due date from the clinic card and snap a photo of the sticker.' },
  { title: 'Before a mall trip', Icon: IdCard, tint: '#dff5ed', ink: '#0f766e',
    detail: 'Sync at home. Check for “Saved offline” beside your sticker, then open Quick-Pass at the gate.' },
  { title: 'When plans change', Icon: MapPinned, tint: '#eee9ff', ink: '#6847aa',
    detail: 'Look up a nearby clinic in Radar. Call to confirm they can see your pet before you leave.' },
];

const questions = [
  ['What works offline?', 'Sync your pets and records before leaving home. Look for “Saved offline” beside each sticker. Stay signed in on this device. Supported browsers can reopen saved records offline after the first online visit. Sign-in and changes need a connection.'],
  ['Will every venue accept Quick-Pass?', 'Each venue sets its own rules. The pass shows records you enter. Check ahead and bring the original card if required.'],
  ['How do I find an emergency vet?', 'Open Vet & Spot Radar, choose an area or use your location, then filter for 24/7 Emergency Vet. Call first to confirm availability and fees.'],
];

export function PetIllustration() {
  return (
    <View style={{ width: '100%', aspectRatio: 1.5 }}>
      <Image source={require('../assets/aspin-puspin.png')} resizeMode="contain"
        accessibilityLabel="An Aspin and a Puspin in front of the Metro Manila skyline"
        style={{ width: '100%', height: '100%' }} />
    </View>
  );
}

export function Welcome() {
  const { isConnected } = useNetworkState();
  const { width } = useWindowDimensions();
  const wide = width >= 860;
  const small = width < 680;
  const [loaded] = useFonts({ Nunito_900Black });
  const router = useRouter();
  const scroll = useRef<ScrollView>(null);
  const positions = useRef<Record<string, number>>({});
  const [expanded, setExpanded] = useState<number | null>(null);
  const signup = () => router.push({ pathname: '/login', params: { mode: 'signup' } });
  const signin = () => router.push('/login');
  const size = wide ? Math.min(64, width * 0.049) : Math.min(52, width * 0.095);
  const headline = {
    fontSize: size, lineHeight: size * 1.1, letterSpacing: -size * 0.04,
    ...(loaded ? { fontFamily: 'Nunito_900Black' } : { fontWeight: '900' as const }),
  };
  function scrollTo(label: string) {
    const reduced = Platform.OS === 'web' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    scroll.current?.scrollTo({ y: positions.current[label] ?? 0, animated: !reduced });
  }
  const start = (label: string) => (
    <Pressable accessibilityRole="button" onPress={signup}
      style={cardShadow} className="min-h-14 flex-row items-center justify-center gap-3 rounded-full bg-teal-700 px-5 active:bg-teal-900">
      <Text className="text-base font-bold text-white">{label}</Text>
      <ArrowRight size={20} color="white" />
    </Pressable>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fffdf8' }}>
      {Platform.OS === 'web' && isConnected === false && (
        <Text accessibilityRole="alert" className="bg-amber-100 px-4 py-2 text-center text-amber-950">
          You’re offline. Reconnect to sign in or create a pet passport.
        </Text>
      )}
      <View className="border-b border-teal-900/10 bg-white">
        <View className="w-full flex-row items-center justify-between self-center px-5 py-4" style={{ maxWidth: pageWidth }}>
          <Brand />
          {wide && <View className="flex-row gap-8">
            {['Features', 'How it works', 'FAQ'].map(label => (
              <Pressable key={label} accessibilityRole="button" className="min-h-11 justify-center active:opacity-60"
                onPress={() => scrollTo(label)}>
                <Text className="text-base font-semibold text-teal-950 hover:text-teal-700">{label}</Text>
              </Pressable>
            ))}
          </View>}
          <View className="flex-row items-center gap-5">
            <Pressable accessibilityRole="button" onPress={signin} className="min-h-11 justify-center active:opacity-60">
              <Text className="text-base font-bold text-teal-800">Sign In</Text>
            </Pressable>
            {!small && <Pressable accessibilityRole="button" onPress={signup} className="min-h-11 justify-center rounded-full bg-teal-700 px-6 active:bg-teal-900">
              <Text className="text-base font-bold text-white">Sign Up</Text>
            </Pressable>}
          </View>
        </View>
      </View>
      <ScrollView ref={scroll} className="ap-sunrise">
        <View className="w-full self-center px-5 pb-12" style={{ maxWidth: pageWidth }}>
          <View className="ap-reveal" style={{ flexDirection: wide ? 'row' : 'column', paddingTop: wide ? 44 : 28, alignItems: 'center' }}>
            <View style={{ width: wide ? '48%' : '100%', alignItems: wide ? 'flex-start' : 'center' }}>
              <View className="mb-4 flex-row items-center gap-2 rounded-full bg-amber-100 px-3 py-1.5">
                <Sun color="#b6600b" fill="#fbbf24" size={17} />
                <Text className="text-sm font-bold text-amber-900">Made for Filipino fur parents</Text>
              </View>
              <Text accessibilityRole="header" style={[headline, { textAlign: wide ? 'left' : 'center' }]} className="text-teal-950">
                Your pet’s health,{'\n'}<Text className="text-teal-700">always at hand.</Text>
              </Text>
              <View style={{ width: size * 3.6, marginLeft: wide ? size * 3.3 : size * 2.5 }}>
                <Svg height={14} width="100%" viewBox="0 0 210 14" accessible={false}>
                  <Path d="M2 10 Q98 -8 207 7 Q211 10 206 12 Q101 4 3 14 Q-2 13 2 10" fill="#f6b73c" />
                </Svg>
              </View>
              <Text className="mb-6 mt-4 text-slate-600" style={{ maxWidth: 460, fontSize: small ? 16 : 19,
                lineHeight: small ? 24 : 29, textAlign: wide ? 'left' : 'center' }}>
                Track vaccines, show proof at the gate and find nearby vets and pet-friendly spots.
              </Text>
              <View className="flex-row flex-wrap justify-center gap-3">
                {start('Get Started')}
                <Pressable accessibilityRole="button" onPress={() => scrollTo('Features')}
                  className="min-h-14 justify-center rounded-full border border-teal-700 bg-white px-4 active:bg-teal-50">
                  <Text className="text-base font-bold text-teal-800">Preview</Text>
                </Pressable>
              </View>
            </View>
            <View className="ap-float" style={{ width: wide ? '52%' : '100%', maxWidth: wide ? 640 : 480, marginTop: wide ? 0 : 22 }}>
              <PetIllustration />
            </View>
          </View>
          <View onLayout={event => { positions.current.Features = event.nativeEvent.layout.y; }}
            style={{ paddingTop: wide ? 52 : 30 }}>
            <FeaturePreview />
          </View>
          <View onLayout={event => { positions.current['How it works'] = event.nativeEvent.layout.y; }} className="gap-6 py-12">
            <Text accessibilityRole="header" className="text-3xl font-extrabold tracking-tight text-teal-950">How it works</Text>
            <View className="gap-4" style={{ flexDirection: small ? 'column' : 'row' }}>
              {steps.map(({ title, detail, Icon, tint, ink }) => (
                <View key={title} className="ap-card gap-3 rounded-3xl border border-stone-200 bg-white p-5"
                  style={[cardShadow, { flex: small ? undefined : 1 }]}>
                  <View className="self-start rounded-2xl p-3" style={{ backgroundColor: tint }}>
                    <Icon size={26} color={ink} />
                  </View>
                  <Text className="text-xl font-extrabold tracking-tight text-teal-950">{title}</Text>
                  <Text className="text-base leading-6 text-slate-600">{detail}</Text>
                </View>
              ))}
            </View>
          </View>
          <View onLayout={event => { positions.current.FAQ = event.nativeEvent.layout.y; }}
            className="gap-6 border-t border-stone-200 py-8" style={{ flexDirection: wide ? 'row' : 'column' }}>
            <Text accessibilityRole="header" style={{ width: wide ? '35%' : '100%' }}
              className="text-3xl font-extrabold tracking-tight text-teal-950">Frequently asked questions</Text>
            <View style={{ flex: wide ? 1 : undefined }}>
              {questions.map(([title, detail], index) => (
                <View key={title} className="border-b border-stone-200">
                  <Pressable accessibilityRole="button" accessibilityState={{ expanded: expanded === index }}
                    onPress={() => setExpanded(expanded === index ? null : index)} className="flex-row items-center gap-4 py-5 active:opacity-70">
                    <Text className="flex-1 text-lg font-bold text-teal-950">{title}</Text>
                    <ChevronDown color="#115e59" style={{ transform: [{ rotate: expanded === index ? '180deg' : '0deg' }] }} />
                  </Pressable>
                  {expanded === index && <Text className="ap-reveal pb-5 text-base leading-6 text-slate-600">{detail}</Text>}
                </View>
              ))}
            </View>
          </View>
          <View className="flex-row flex-wrap items-center justify-between gap-5 rounded-3xl bg-teal-950 p-6 sm:p-9">
            <Text className="text-2xl font-extrabold text-white">Ready for your first passport?</Text>
            {start('Create your account')}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
