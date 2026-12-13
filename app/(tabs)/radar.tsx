import MapPin from 'lucide-react-native/icons/map-pin';
import { Text, View } from 'react-native';

export default function RadarScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-stone-50 px-8">
      <View className="mb-5 rounded-full bg-teal-100 p-5">
        <MapPin size={32} color="#0f766e" />
      </View>
      <Text accessibilityRole="header" className="text-2xl font-bold text-teal-950">
        Vet &amp; Spot Radar
      </Text>
      <Text className="mt-3 text-center text-base leading-6 text-slate-600">
        Search for nearby vets and pet-friendly places is coming soon.
      </Text>
    </View>
  );
}
