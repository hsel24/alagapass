import { Tabs } from 'expo-router';
import MapPin from 'lucide-react-native/icons/map-pin';
import PawPrint from 'lucide-react-native/icons/paw-print';

export default function TabLayout() {
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: '#0f766e',
      tabBarInactiveTintColor: '#64748b',
      tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
    }}>
      <Tabs.Screen name="index" options={{
        title: 'My Pets',
        tabBarIcon: ({ color, size }) => <PawPrint color={color} size={size} />,
      }} />
      <Tabs.Screen name="radar" options={{
        title: 'Vet & Spot Radar',
        tabBarIcon: ({ color, size }) => <MapPin color={color} size={size} />,
      }} />
    </Tabs>
  );
}
