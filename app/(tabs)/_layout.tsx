import { Redirect, Tabs, usePathname } from 'expo-router';
import MapPin from 'lucide-react-native/icons/map-pin';
import PawPrint from 'lucide-react-native/icons/paw-print';
import { Platform } from 'react-native';

import { useLayout } from '../../components/ui';
import { Welcome } from '../../components/Welcome';
import { useAuth } from '../../lib/auth';

export default function TabLayout() {
  const { account } = useAuth();
  const path = usePathname();
  const { topNav } = useLayout();
  if (!account) return path === '/radar' ? <Redirect href="/login" /> : <Welcome />;

  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: '#0f766e',
      tabBarInactiveTintColor: '#64748b',
      tabBarStyle: topNav ? { display: 'none' } : Platform.OS === 'web' ? { height: 64 } : undefined,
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
