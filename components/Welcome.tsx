import { Nunito_900Black } from '@expo-google-fonts/nunito/900Black';
import { useFonts } from 'expo-font';
import { useRouter } from 'expo-router';
import ArrowRight from 'lucide-react-native/icons/arrow-right';
import BookHeart from 'lucide-react-native/icons/book-heart';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import IdCard from 'lucide-react-native/icons/id-card';
import MapPinned from 'lucide-react-native/icons/map-pinned';
import Sun from 'lucide-react-native/icons/sun';
import { useRef, useState } from 'react';
import { Image, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Brand } from './ui';

const features = [
  { title: 'Instant Quick-Pass', Icon: IdCard, tint: '#dff5ed', ink: '#087763',
    detail: 'Show your pet’s vaccine summary and stickers to a guard or groomer in seconds.' },
  { title: 'Offline vaccine passport', Icon: BookHeart, tint: '#fff0d5', ink: '#a55a0d',
    detail: 'Check saved records and upcoming boosters, even when mobile data drops.' },
  { title: 'Vet & spot radar', Icon: MapPinned, tint: '#eee9ff', ink: '#6847aa',
    detail: 'Find Metro Manila vets and pet-friendly spots. See fees in ₱ and GCash options where listed.' },
];

const steps = [
  ['Add your pet', 'Create a profile with a name, breed and optional photo.'],
  ['Log a vaccine', 'Copy the dates from your vet’s card and add a photo of the sticker.'],
  ['Show your pass', 'Open Show Pass at the gate and tap a sticker to share proof.'],
];

const questions = [
  ['What works offline?', 'Sync your pets and records before leaving home. Look for “Saved offline” beside each sticker. On the web, keep the tab open. Changes and first loads need a connection.'],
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
  const start = (label: string) => (
    <Pressable accessibilityRole="button" onPress={signup}
      className="min-h-14 flex-row items-center justify-center gap-3 rounded-full bg-teal-700 px-5 active:bg-teal-900">
      <Text className="text-base font-bold text-white">{label}</Text>
      <ArrowRight size={20} color="white" />
    </Pressable>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fffdf8' }}>
      <View className="border-b border-stone-200">
        <View className="w-full flex-row items-center justify-between self-center px-5 py-4" style={{ maxWidth: 1200 }}>
          <Brand />
          {wide && <View className="flex-row gap-8">
            {['Features', 'How it works', 'FAQ'].map(label => (
              <Pressable key={label} accessibilityRole="button" className="min-h-11 justify-center active:opacity-60"
                onPress={() => scroll.current?.scrollTo({ y: positions.current[label], animated: true })}>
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
      <ScrollView ref={scroll}>
        <View className="w-full self-center px-5 pb-12" style={{ maxWidth: 1200 }}>
          <View style={{ flexDirection: wide ? 'row' : 'column', paddingTop: wide ? 54 : 32, alignItems: 'center' }}>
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
                <Pressable accessibilityRole="button" onPress={signin}
                  className="min-h-14 justify-center rounded-full border border-teal-700 bg-white px-5 active:bg-teal-50">
                  <Text className="text-base font-bold text-teal-800">Sign In</Text>
                </Pressable>
              </View>
            </View>
            <View style={{ width: wide ? '52%' : '100%', maxWidth: wide ? 640 : 480, marginTop: wide ? 0 : 22 }}>
              <PetIllustration />
            </View>
          </View>
          <View onLayout={event => { positions.current['Features'] = event.nativeEvent.layout.y; }} className="gap-4" style={{ paddingTop: wide ? 58 : 24, flexDirection: small ? 'column' : 'row' }}>
            {features.map(({ title, detail, Icon, tint, ink }) => (
              <View key={title} className="gap-2 rounded-3xl" style={{ backgroundColor: tint, padding: wide ? 26 : 19, flex: small ? undefined : 1 }}>
                <View className="mb-2 self-start rounded-2xl bg-white p-3"><Icon color={ink} size={28} /></View>
                <Text accessibilityRole="header" className="text-xl font-extrabold tracking-tight text-teal-950">{title}</Text>
                <Text className="text-base leading-6 text-slate-700">{detail}</Text>
              </View>
            ))}
          </View>
          <View onLayout={event => { positions.current['How it works'] = event.nativeEvent.layout.y; }} className="gap-6 py-14">
            <Text accessibilityRole="header" className="text-center text-3xl font-extrabold tracking-tight text-teal-950">How it works</Text>
            <View className="gap-6" style={{ flexDirection: small ? 'column' : 'row' }}>
              {steps.map(([title, detail], index) => (
                <View key={title} className="items-center gap-2 px-4" style={{ flex: small ? undefined : 1 }}>
                  <Text className="rounded-full bg-teal-100 px-4 py-2 text-lg font-bold text-teal-900">{index + 1}</Text>
                  <Text className="text-lg font-bold text-teal-950">{title}</Text>
                  <Text className="text-center text-base leading-6 text-slate-600">{detail}</Text>
                </View>
              ))}
            </View>
          </View>
          <View onLayout={event => { positions.current['FAQ'] = event.nativeEvent.layout.y; }} className="w-full max-w-3xl self-center border-t border-stone-200 py-8">
            <Text accessibilityRole="header" className="mb-4 text-center text-3xl font-extrabold tracking-tight text-teal-950">Frequently asked questions</Text>
            {questions.map(([title, detail], index) => (
              <View key={title} className="border-b border-stone-200">
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: expanded === index }}
                  onPress={() => setExpanded(expanded === index ? null : index)} className="flex-row items-center gap-4 py-5 active:opacity-70">
                  <Text className="flex-1 text-lg font-bold text-teal-950">{title}</Text>
                  <ChevronDown color="#115e59" style={{ transform: [{ rotate: expanded === index ? '180deg' : '0deg' }] }} />
                </Pressable>
                {expanded === index && <Text className="pb-5 text-base leading-6 text-slate-600">{detail}</Text>}
              </View>
            ))}
          </View>
          <View className="items-center">{start('Create your account')}</View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
