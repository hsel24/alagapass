import { Redirect, Tabs, usePathname } from 'expo-router';
import MapPin from 'lucide-react-native/icons/map-pin';
import PawPrint from 'lucide-react-native/icons/paw-print';
import { Platform, useWindowDimensions } from 'react-native';

import { useDesktopWeb } from '../../components/ui';
import { Welcome } from '../../components/Welcome';
import { useAuth } from '../../lib/auth';

export default function TabLayout() {
  const { account } = useAuth();
  const path = usePathname();
  const { width } = useWindowDimensions();
  const desktop = useDesktopWeb();
  const wide = Platform.OS === 'web' && width >= 860;
  if (!account) return path === '/radar' ? <Redirect href="/login" /> : <Welcome />;

  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: '#0f766e',
      tabBarInactiveTintColor: '#64748b',
      tabBarPosition: wide ? 'top' : 'bottom',
      tabBarLabelPosition: wide ? 'beside-icon' : 'below-icon',
      tabBarStyle: desktop ? { display: 'none' } : wide
        ? { height: 68, paddingHorizontal: Math.max(20, (width - 620) / 2), paddingVertical: 9 }
        : Platform.OS === 'web' ? { height: 64 } : undefined,
      tabBarItemStyle: wide ? { borderRadius: 16 } : undefined,
      tabBarActiveBackgroundColor: wide ? '#e0f6ef' : undefined,
      tabBarLabelStyle: { fontSize: wide ? 16 : 12, fontWeight: '600' },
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
