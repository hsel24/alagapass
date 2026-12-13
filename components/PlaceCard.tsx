import * as Clipboard from 'expo-clipboard';
import Copy from 'lucide-react-native/icons/copy';
import MapPin from 'lucide-react-native/icons/map-pin';
import Navigation from 'lucide-react-native/icons/navigation';
import Phone from 'lucide-react-native/icons/phone';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { openDialer, openDirections, type MapsApp } from '../lib/directions';
import type { NearbyPetPlace } from '../types/database';
import { cardShadow } from './ui';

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
    case '24/7': return 'Emergency vet';
    case 'after_hours': return 'Vet · After-hours emergencies';
    case 'on_call': return 'Vet · On-call emergencies';
    case 'none': return 'Regular vet';
  }
}

function VetFees({ place }: { place: NearbyPetPlace }) {
  const { consultation_fee_php: consult, emergency_fee_php: emergency } = place;
  return (
    <View className="gap-1">
      {consult === null && emergency === null && !place.fee_note && <Text className="font-semibold text-slate-800">Fees unavailable</Text>}
      {consult !== null && <Text className="font-semibold text-slate-800">Consultation {pesos.format(consult)}</Text>}
      {emergency !== null && <Text className="font-semibold text-slate-800">Emergency {pesos.format(emergency)}</Text>}
      {!!place.fee_note && <Text className="leading-5 text-slate-600">{place.fee_note}</Text>}
      <Text className="leading-5 text-slate-600">Call first to confirm intake and current fees.</Text>
    </View>
  );
}

export function PlaceCard({ place }: { place: NearbyPetPlace }) {
  const [message, setMessage] = useState('');
  const vet = place.kind === 'vet';
  const emergency = vet && place.emergency_service === '24/7';
  const verified = place.verified_at && new Date(place.verified_at).toLocaleDateString('en-PH', {
    timeZone: 'Asia/Manila', month: 'short', day: 'numeric', year: 'numeric',
  });

  async function navigate(app: MapsApp) {
    setMessage('');
    try {
      await openDirections(app, place);
    } catch {
      setMessage(`Could not open ${app}. Copy the address or try the other map.`);
    }
  }

  async function copyAddress() {
    try {
      if (!await Clipboard.setStringAsync(place.address)) throw new Error('Clipboard unavailable');
      setMessage('Address copied.');
    } catch {
      setMessage('Press and hold the address to copy it.');
    }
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
    <View style={cardShadow} className="ap-card mb-4 flex-1 gap-3 rounded-3xl border border-teal-900/10 bg-white p-5 lg:p-6">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1 gap-1">
          <Text className="text-sm font-semibold text-teal-800">{category(place)}</Text>
          <Text accessibilityRole="header" className="text-xl font-bold leading-7 text-teal-950">{place.name}</Text>
        </View>
        <Text className="rounded-xl bg-stone-100 px-2.5 py-2 font-bold text-slate-800">
          {place.distance_m > 0 && place.distance_m < 100 ? '<0.1' : (place.distance_m / 1000).toFixed(1)} km
        </Text>
      </View>
      {(emergency || place.accepts_gcash === true) && (
        <View className="flex-row flex-wrap gap-2">
          {emergency && <Text className="rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-900">24/7 Emergency</Text>}
          {place.accepts_gcash && <Text className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-900">GCash</Text>}
        </View>
      )}
      <View className="flex-row items-center gap-2">
        <MapPin size={17} color="#64748b" />
        <Text selectable className="flex-1 leading-5 text-slate-700">{place.address}</Text>
      </View>
      <View className="gap-2 rounded-2xl bg-stone-50 p-3">
        {vet ? <VetFees place={place} /> : (
          <View className="gap-1">
            <Text className="font-bold text-slate-800">Pet entry</Text>
            {!!place.pet_rules && <Text className="leading-5 text-slate-700">{place.pet_rules}</Text>}
            <Text className="leading-5 text-slate-600">Confirm entry, diaper and carrier rules with the venue.</Text>
          </View>
        )}
        <Text className="text-xs font-medium text-slate-600">
          {verified ? 'Last verified ' + verified : 'Unverified listing · Approximate pin'}
        </Text>
      </View>
      {place.phone && <Text selectable className="font-semibold text-slate-700">{place.phone}</Text>}
      <View className="mt-auto flex-row flex-wrap gap-1.5">
        {place.phone && <Pressable accessibilityRole="button" onPress={call} accessibilityLabel={`Call ${place.name}`}
          className="min-h-14 min-w-16 flex-1 items-center justify-center gap-1 rounded-xl bg-teal-700 active:bg-teal-900">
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
