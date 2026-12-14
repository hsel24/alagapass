import { Link, usePathname } from 'expo-router';
import LogOut from 'lucide-react-native/icons/log-out';
import MapPinned from 'lucide-react-native/icons/map-pinned';
import PawPrint from 'lucide-react-native/icons/paw-print';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { linen } from '../lib/surfaces.json';
import { Alert } from '../lib/alert';
import { useAuth } from '../lib/auth';
import { usePets } from '../lib/pets';
import { Brand, pageWidth, useLayout } from './ui';

export function SignOut({ labeled = false }: { labeled?: boolean }) {
  const { signOut } = useAuth();
  const { saving } = usePets();
  function confirmSignOut() {
    Alert.alert('Sign out?', 'This removes your offline profiles, passports and photos from this device.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out', style: 'destructive', onPress: () => {
          void signOut().catch(() => Alert.alert('Sign-out could not be confirmed', 'Check your connection and try again.'));
        },
      },
    ]);
  }

  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Sign out" onPress={confirmSignOut}
      disabled={saving} className="flex-row items-center gap-2 rounded-full bg-stone-100 p-3 active:bg-stone-200">
      <LogOut color="#475569" size={20} />
      {labeled && <Text className="font-bold text-slate-700">Sign out</Text>}
    </Pressable>
  );
}

const destinations = [
  { href: '/', name: 'My Pets', Icon: PawPrint },
  { href: '/radar', name: 'Vet & Spot Radar', Icon: MapPinned },
] as const;

export function DesktopHeader() {
  const { topNav, desktop } = useLayout();
  const path = usePathname();
  const passport = path.startsWith('/pet/') && path !== '/pet/new';
  if (!topNav || !(passport || path === '/' || path === '/radar')) return null;
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ backgroundColor: linen }}>
      <View style={{ maxWidth: pageWidth }} className="w-full flex-row items-center justify-between self-center border-b border-surface-line px-5 py-2 lg:py-4">
        <Link href="/" asChild>
          <Pressable accessibilityRole="link" accessibilityLabel="AlagaPass home"><Brand /></Pressable>
        </Link>
        <View className="flex-row gap-2" role="navigation" accessibilityLabel="Main navigation">
          {destinations.map(({ href, name, Icon }) => {
            const active = href === '/' ? path !== '/radar' : path === href;
            return (
              <Link key={href} href={href} asChild>
                <Pressable accessibilityRole="link" aria-current={active ? 'page' : undefined}
                  className={`min-h-12 flex-row items-center gap-2 rounded-full px-3 lg:px-5 active:bg-teal-100 ${active ? 'bg-teal-100' : 'hover:bg-stone-100'}`}>
                  <Icon color={active ? '#115e59' : '#475569'} size={20} />
                  <Text className={`text-base font-bold ${active ? 'text-teal-900' : 'text-slate-600'}`}>{name}</Text>
                </Pressable>
              </Link>
            );
          })}
        </View>
        <SignOut labeled={desktop} />
      </View>
    </SafeAreaView>
  );
}
