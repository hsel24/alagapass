import Stethoscope from 'lucide-react-native/icons/stethoscope';
import Store from 'lucide-react-native/icons/store';
import BadgeCheck from 'lucide-react-native/icons/badge-check';
import CircleAlert from 'lucide-react-native/icons/circle-alert';
import Copy from 'lucide-react-native/icons/copy';
import MapPin from 'lucide-react-native/icons/map-pin';
import Navigation from 'lucide-react-native/icons/navigation';
import Phone from 'lucide-react-native/icons/phone';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { copyText } from '../lib/clipboard';
import { openDialer, openDirections, type MapsApp } from '../lib/directions';
import { distanceLabel } from '../lib/radar';
import type { NearbyPetPlace } from '../types/database';
import { Heading, cardShadow } from './ui';

const pesos = new Intl.NumberFormat('en-PH', {
  style: 'currency', currency: 'PHP', minimumFractionDigits: 0, maximumFractionDigits: 2,
});

function category(place: NearbyPetPlace) {
  if (place.kind === 'pet_friendly') {
    if (place.spot_type === 'mall') return 'Mall';
    if (place.spot_type === 'cafe') return 'Cafe';
    return 'Pet-friendly spot';
  }
  switch (place.emergency_service) {
    case '24/7': return '24/7 Emergency';
    case 'after_hours': return 'Vet · After-hours emergencies';
    case 'on_call': return 'Vet · On-call emergencies';
    case 'none': return 'Regular vet';
  }
}

function VetFees({ place }: { place: NearbyPetPlace }) {
  const { consultation_fee_php: consult, emergency_fee_php: emergency } = place;
  return (
    <View className="gap-2">
      <Text className="text-xs font-bold uppercase tracking-widest text-teal-800">Listed fees</Text>
      {consult === null && emergency === null && !place.fee_note && <Text className="font-semibold text-slate-800">Fees unavailable</Text>}
      <View className="flex-row flex-wrap gap-2">
        {consult !== null && <Text className="rounded-lg bg-white px-3 py-2 font-bold text-teal-950">Consultation {pesos.format(consult)}</Text>}
        {emergency !== null && <Text className="rounded-lg bg-white px-3 py-2 font-bold text-rose-900">Emergency {pesos.format(emergency)}</Text>}
      </View>
      {!!place.fee_note && <Text className="leading-5 text-slate-700">{place.fee_note}</Text>}
    </View>
  );
}

function Verification({ place }: { place: NearbyPetPlace }) {
  const verified = place.verified_at && new Date(place.verified_at).toLocaleDateString('en-PH', {
    timeZone: 'Asia/Manila', month: 'short', day: 'numeric', year: 'numeric',
  });
  return (
    <View className={`flex-row items-start gap-2 rounded-2xl p-3 ${verified ? 'bg-stone-50' : 'bg-amber-50'}`}>
      {verified ? <BadgeCheck size={18} color="#115e59" /> : <CircleAlert size={18} color="#92400e" />}
      <View className="flex-1 gap-1">
        <Text className={verified ? 'font-bold text-teal-900' : 'font-bold text-amber-900'}>
          {verified ? 'Last verified ' + verified : 'Unverified listing · Approximate pin'}
        </Text>
        <Text className="leading-5 text-slate-700">{place.kind === 'vet'
          ? 'Call ahead to confirm location, current fees and whether the vet can see your pet.'
          : 'Call ahead to confirm entry, diaper and carrier rules with the venue.'}</Text>
        {!place.phone && <Text className="text-sm font-semibold text-slate-600">No phone listed. Check the branch’s official page.</Text>}
      </View>
    </View>
  );
}

export function PlaceCard({ place }: { place: NearbyPetPlace }) {
  const [message, setMessage] = useState('');
  const vet = place.kind === 'vet';
  const emergency = vet && place.emergency_service === '24/7';

  async function navigate(app: MapsApp) {
    setMessage('');
    try {
      await openDirections(app, place);
    } catch {
      setMessage(`Could not open ${app}. Copy the address or try the other map.`);
    }
  }

  async function copyAddress() {
    setMessage(await copyText(place.address) ? 'Address copied.' : 'Press and hold the address to copy it.');
  }

  async function call() {
    if (!place.phone) return;
    setMessage('');
    try {
      await openDialer(place.phone);
    } catch {
      setMessage('Dialer unavailable. Press and hold the phone number to copy it.');
    }
  }

  return (
    <View style={cardShadow} className="ap-card mb-5 flex-1 gap-4 rounded-3xl border border-surface-line bg-surface p-5 lg:p-6">
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-1 flex-row flex-wrap gap-2">
          <Text className={`max-w-full rounded-lg px-2.5 py-1.5 text-xs font-bold ${emergency ? 'bg-rose-100 text-rose-900' : 'bg-teal-50 text-teal-900'}`}>
            {category(place)}
          </Text>
          {place.accepts_gcash === true ? (
            <Text className="rounded-full bg-blue-700 px-2.5 py-1.5 text-xs font-bold text-white">GCash</Text>
          ) : (
            <Text className="max-w-full rounded-lg bg-stone-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700">
              {place.accepts_gcash === false ? 'No GCash' : 'Payment unconfirmed'}
            </Text>
          )}
        </View>
        <Text className="rounded-full bg-teal-deep px-3 py-2 font-bold text-white">{distanceLabel(place.distance_m)}</Text>
      </View>
      <View className="flex-row items-start gap-3">
        <View className={`rounded-2xl p-3 ${emergency ? 'bg-accent-peach' : 'bg-mint-soft'}`}>
          {vet ? <Stethoscope size={22} color={emergency ? '#982f36' : '#075449'} /> : <Store size={22} color="#075449" />}
        </View>
        <View className="flex-1 gap-1">
          <Heading className="text-xl leading-7 text-ink lg:text-2xl">{place.name}</Heading>
          <Text selectable className="leading-5 text-ink-muted">{place.address}</Text>
        </View>
      </View>
      <View className="rounded-2xl bg-surface-muted p-4">
        {vet ? <VetFees place={place} /> : (
          <View className="gap-2">
            <Text className="text-xs font-bold uppercase tracking-widest text-teal-800">Pet entry</Text>
            <Text className="leading-5 text-slate-800">{place.pet_rules || 'No entry rules listed.'}</Text>
          </View>
        )}
      </View>
      <Verification place={place} />
      {place.phone && <Text selectable className="font-semibold text-slate-700">{place.phone}</Text>}
      <View className="mt-auto flex-row flex-wrap gap-2 border-t border-surface-line pt-4">
        {place.phone && <Pressable accessibilityRole="button" onPress={call} accessibilityLabel={`Call ${place.name}`}
          className="min-h-14 min-w-16 flex-1 items-center justify-center gap-1 rounded-xl bg-brand active:bg-teal-900">
          <Phone color="white" size={18} />
          <Text className="text-xs font-bold text-white">{vet ? 'Call first' : 'Call'}</Text>
        </Pressable>}
        {(['Waze', 'Google Maps'] as const).map(app => (
          <Pressable key={app} accessibilityRole="link" accessibilityLabel={app} onPress={() => navigate(app)}
            className="min-h-14 min-w-12 flex-1 items-center justify-center gap-1 rounded-xl bg-teal-50 active:bg-teal-100">
            {app === 'Waze' ? <Navigation size={18} color="#115e59" /> : <MapPin size={18} color="#115e59" />}
            <Text className="text-xs font-bold text-teal-900">{app === 'Waze' ? app : 'Maps'}</Text>
          </Pressable>
        ))}
        <Pressable accessibilityRole="button" accessibilityLabel="Copy address" onPress={copyAddress}
          className="min-h-14 min-w-12 flex-1 items-center justify-center gap-1 rounded-xl bg-stone-100 active:bg-stone-200">
          <Copy size={18} color="#115e59" />
          <Text className="text-xs font-bold text-teal-900">Copy</Text>
        </Pressable>
      </View>
      {!!message && <Text accessibilityRole="alert" className="text-sm text-slate-800">{message}</Text>}
    </View>
  );
}
