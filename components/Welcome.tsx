import { useNetworkState } from 'expo-network';
import { useRouter } from 'expo-router';
import ArrowRight from 'lucide-react-native/icons/arrow-right';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import IdCard from 'lucide-react-native/icons/id-card';
import PawPrint from 'lucide-react-native/icons/paw-print';
import Menu from 'lucide-react-native/icons/menu';
import X from 'lucide-react-native/icons/x';
import Sun from 'lucide-react-native/icons/sun';
import { useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Intro } from './Intro';
import { FeaturePreview } from './FeaturePreview';
import { linen } from '../lib/surfaces.json';
import { FeatureGrid, OutingGuide } from './FeatureGrid';
import { Brand, Eyebrow, Heading, cardShadow, pageWidth, useLayout } from './ui';

const steps = [
  { title: 'Add your pet', Icon: PawPrint, tint: '#def6ec', ink: '#075449',
    detail: 'Start with a name and species. A photo is optional and anyone with its link can view it.' },
  { title: 'Log a vaccine', Icon: CalendarDays, tint: '#fff0d5', ink: '#92400e',
    detail: 'Copy the given date and any due date from the booklet. Crop photos to the sticker so personal details stay out of view.' },
  { title: 'Check the pass', Icon: IdCard, tint: '#eee9ff', ink: '#59439b',
    detail: 'Open Quick-Pass, check the dates and try the saved sticker before leaving. Bring the original booklet if the venue requires it.' },
];

const questions = [
  ['What works offline?', 'Sync your pets and records before leaving home. Look for “Saved offline” beside each sticker. Stay signed in on this device. Reopening in a browser requires a previous online visit, a saved app and retained browser storage. Sign-in and changes need a connection.'],
  ['What can a guard see?', 'Quick-Pass shows your pet, the latest vaccine dates and the sync time. Sticker photos open on request, so crop out personal details. Contact information, expenses and private notes stay off the pass.'],
  ['Will every venue accept Quick-Pass?', 'Each venue sets its own rules. The pass shows records you enter. Check ahead and bring the original card if required.'],
  ['Where do follow-ups appear?', 'A recorded follow-up date appears in Upcoming & Overdue Care on the pet’s passport. Open the app to check it. AlagaPass doesn’t send scheduled alerts.'],
  ['Does Radar need my location?', 'You can choose an area manually. Radar starts in Mandaluyong and only asks for your current location when you tap Use my location.'],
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

const sections = ['Features', 'How It Works', 'FAQ'] as const;
type Section = typeof sections[number] | 'Home';

function Questions() {
  const [expanded, setExpanded] = useState<number | null>(null);
  return (
    <View className="gap-6 border-t border-surface-line py-12 md:flex-row lg:py-16">
      <Heading className="text-3xl text-ink md:w-1/3 lg:text-4xl">Frequently asked questions</Heading>
      <View style={cardShadow} className="rounded-3xl bg-white px-5 pb-2 md:flex-1 md:px-7">
        {questions.map(([title, detail], index) => (
          <View key={title} className="border-b border-surface-line">
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: expanded === index }}
              onPress={() => setExpanded(expanded === index ? null : index)} className="flex-row items-center gap-4 py-5">
              <Text className="flex-1 text-lg font-bold text-ink">{title}</Text>
              <ChevronDown color="#115e59" style={{ transform: [{ rotate: expanded === index ? '180deg' : '0deg' }] }} />
            </Pressable>
            {expanded === index && <Text className="ap-reveal pb-5 text-base leading-6 text-ink-muted">{detail}</Text>}
          </View>
        ))}
      </View>
    </View>
  );
}

function Steps() {
  return (
    <View className="gap-8 py-12 lg:py-20">
      <View className="gap-2">
        <Eyebrow>Your first passport</Eyebrow>
        <Heading className="text-3xl text-ink md:text-4xl">How it works</Heading>
      </View>
      <View className="gap-4 md:flex-row">
        {steps.map(({ title, detail, Icon, tint, ink }, index) => (
          <View key={title} style={cardShadow} className="ap-paper gap-3 rounded-3xl border border-white bg-white p-5 md:flex-1 lg:p-7">
            <View className="flex-row items-center gap-4">
              <View className="rounded-2xl p-3" style={{ backgroundColor: tint }}><Icon size={24} color={ink} /></View>
              <Text className="text-xs font-extrabold uppercase tracking-widest text-brand-dark">Step 0{index + 1}</Text>
              <View className="h-px flex-1 bg-surface-line" />
            </View>
            <Heading className="text-xl text-ink lg:text-2xl">{title}</Heading>
            <Text className="text-base leading-6 text-ink-muted">{detail}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function Welcome() {
  const { isConnected } = useNetworkState();
  const { width, mobile, desktop } = useLayout();
  const router = useRouter();
  const scroll = useRef<ScrollView>(null);
  const positions = useRef<Partial<Record<Section, number>>>({});
  const [menu, setMenu] = useState(false);
  const signup = () => router.push({ pathname: '/login', params: { mode: 'signup' } });
  const signin = () => router.push('/login');
  const size = Math.min(65, width * (mobile ? 0.092 : 0.052));

  // Section positions are relative to the content just below the sticky header.
  function scrollTo(label: Section) {
    setMenu(false);
    const reduced = Platform.OS === 'web' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    scroll.current?.scrollTo({ y: positions.current[label] ?? 0, animated: !reduced });
  }

  const start = (label: string) => (
    <Pressable accessibilityRole="button" onPress={signup}
      style={cardShadow} className="min-h-14 max-w-full flex-row items-center justify-center gap-3 rounded-full bg-brand px-6 active:bg-brand-dark">
      <Text className="shrink text-center text-base font-bold text-white">{label}</Text>
      <ArrowRight size={19} color="white" />
    </Pressable>
  );
  const links = (inverse = false) => sections.map(label => (
    <Pressable key={label} accessibilityRole="button" className="min-h-11 justify-center" onPress={() => scrollTo(label)}>
      <Text className={`font-bold lg:text-base ${inverse ? 'text-teal-50' : 'text-ink hover:text-brand'}`}>{label}</Text>
    </Pressable>
  ));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: linen }}>
      {Platform.OS === 'web' && isConnected === false && (
        <Text accessibilityRole="alert" className="bg-amber-100 px-4 py-2 text-center text-amber-950">
          You’re offline. Reconnect to sign in or create a pet passport.
        </Text>
      )}
      <ScrollView ref={scroll} stickyHeaderIndices={[0]}>
        <View className="ap-glass bg-linen/95">
          <View className="w-full flex-row items-center justify-between self-center px-3 py-3 md:px-5 lg:py-4" style={{ maxWidth: pageWidth }}>
            <Intro stage="brand">
              <Pressable accessibilityRole="button" accessibilityLabel="AlagaPass home" onPress={() => scrollTo('Home')}><Brand /></Pressable>
            </Intro>
            {!mobile && <View role="navigation" className="flex-row gap-5 lg:gap-9">{links()}</View>}
            <View className="flex-row items-center gap-2 md:gap-3 lg:gap-5">
              <Pressable accessibilityRole="button" onPress={signin} className="min-h-11 justify-center">
                <Text className="text-sm font-bold text-brand-dark md:text-base">Sign In</Text>
              </Pressable>
              {mobile ? (
                <Pressable accessibilityRole="button" accessibilityLabel="Menu" accessibilityState={{ expanded: menu }}
                  className="min-h-11 min-w-11 items-center justify-center rounded-full bg-mint-soft" onPress={() => setMenu(!menu)}>
                  {menu ? <X color="#075449" size={21} /> : <Menu color="#075449" size={21} />}
                </Pressable>
              ) : (
                <Pressable accessibilityRole="button" onPress={signup} className="min-h-11 justify-center rounded-full bg-brand px-5 active:bg-brand-dark">
                  <Text className="text-base font-bold text-white">Get Started</Text>
                </Pressable>
              )}
            </View>
          </View>
          {mobile && menu && <View className="gap-1 px-5 pb-4">{links()}{start('Create a passport')}</View>}
        </View>
        <View className="ap-sunrise">
          <View className="w-full self-center px-5" style={{ maxWidth: pageWidth }}>
            <View className="items-center gap-6 pb-8 pt-8 md:flex-row md:gap-0 md:pb-12 lg:pt-12">
              <Intro stage="copy" className="w-full md:w-[48%]">
                <View className="items-center md:items-start">
                  <View className="ap-badge mb-5 flex-row items-center gap-2 rounded-full bg-sand px-3 py-2">
                    <Sun color="#92400e" fill="#ffbd45" size={17} />
                    <Text className="text-sm font-bold text-amber-900">Made for Filipino furparents</Text>
                  </View>
                  <Heading style={{ fontSize: size, lineHeight: size * 1.08, letterSpacing: -size * 0.044, textAlign: mobile ? 'center' : 'left' }}
                    className="text-ink">Your pet’s records,{'\n'}<Text className="text-brand">ready to show.</Text></Heading>
                  <View style={{ width: size * 3.6, marginLeft: size * (mobile ? 2.8 : 2.6) }}>
                    <Svg height={14} width="100%" viewBox="0 0 210 14" accessible={false}>
                      <Path d="M2 10 Q98 -8 207 7 Q211 10 206 12 Q101 4 3 14 Q-2 13 2 10" fill="#ffbd45" />
                    </Svg>
                  </View>
                  <Text className="mb-7 mt-4 max-w-md text-center text-base leading-6 text-ink-muted md:text-left lg:text-xl lg:leading-8">
                    Keep vaccine dates and stickers handy, even offline. Show Quick-Pass at the gate or find a nearby vet in Metro Manila.
                  </Text>
                  <View className="flex-row flex-wrap items-center justify-center gap-4">
                    {start(mobile ? 'Get Started' : desktop ? 'Create a passport' : 'Sign up')}
                    <Pressable accessibilityRole="button" onPress={() => scrollTo('How It Works')}
                      className="min-h-12 flex-row items-center gap-1 rounded-full px-2">
                      <Text className="text-base font-bold text-brand-dark">How it works</Text>
                      <ChevronDown color="#075449" size={18} />
                    </Pressable>
                  </View>
                </View>
              </Intro>
              <View className="w-full items-center md:w-[52%]">
                <Intro stage="art" className="w-full">
                  <PetIllustration />
                  {!mobile && <View aria-hidden pointerEvents="none" style={cardShadow}
                    className="ap-badge absolute right-1 top-3 flex-row items-center gap-2 rounded-full border border-white bg-white/95 px-4 py-2">
                    <PawPrint size={17} color="#087568" fill="#99e5ca" />
                    <Text className="font-bold text-brand-dark">Aspin &amp; Puspin</Text>
                  </View>}
                </Intro>
                <Intro stage="preview" className="w-full md:px-2" style={{ marginTop: -Math.min(68, width * (mobile ? 0.085 : 0.05)) }}>
                  <FeaturePreview />
                </Intro>
              </View>
            </View>
            <View onLayout={e => { positions.current.Features = e.nativeEvent.layout.y; }} className="pt-8">
              <FeatureGrid />
              <OutingGuide />
            </View>
            <View onLayout={e => { positions.current['How It Works'] = e.nativeEvent.layout.y; }}>
              <Steps />
            </View>
            <View onLayout={e => { positions.current.FAQ = e.nativeEvent.layout.y; }}>
              <Questions />
            </View>
            <View className="ap-paper mb-12 flex-row flex-wrap items-center justify-between gap-5 rounded-3xl bg-mint-soft p-6 md:p-9">
              <Heading className="text-2xl text-ink md:text-3xl">Ready for your first passport?</Heading>
              {start('Create your account')}
            </View>
          </View>
        </View>
        <View className="ap-editorial bg-teal-950">
          <View style={{ maxWidth: pageWidth }} className="w-full self-center gap-7 px-5 py-10">
            <View className="gap-6 md:flex-row md:justify-between">
              <View className="max-w-sm gap-3 md:flex-1">
                <Brand inverse />
                <Text className="text-base leading-6 text-teal-100">
                  Made for days out in Metro Manila, from a morning at the groomer to a last-minute vet visit.
                </Text>
              </View>
              <View className="items-start">
                <Text className="mb-2 text-xs font-bold uppercase tracking-widest text-teal-200">Explore</Text>
                {links(true)}
                <Pressable accessibilityRole="button" className="min-h-11 justify-center" onPress={() => scrollTo('Home')}><Text className="font-bold text-white">Back to top</Text></Pressable>
              </View>
              <View className="items-start">
                <Text className="mb-2 text-xs font-bold uppercase tracking-widest text-teal-200">Account</Text>
                <Pressable accessibilityRole="button" className="min-h-11 justify-center" onPress={signin}><Text className="font-bold text-white">Sign in</Text></Pressable>
                <Pressable accessibilityRole="button" className="min-h-11 justify-center" onPress={signup}><Text className="font-bold text-white">Sign up</Text></Pressable>
              </View>
            </View>
            <View className="gap-3 border-t border-teal-800 pt-6 md:flex-row md:justify-between">
              <Text className="max-w-2xl leading-5 text-teal-100 md:flex-1">
                Records are owner-entered. AlagaPass cannot verify vaccinations or guarantee entry. A venue may require the original physical booklet. Call first to confirm availability or entry rules.
              </Text>
              <Text className="font-semibold text-teal-100">© {new Date().getFullYear()} AlagaPass</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
