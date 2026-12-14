import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from 'react-native';

import { Heading } from './ui';

// A decorative sibling of the router. Session restoration and deep links never wait for motion.
export function Preloader() {
  const [visible, setVisible] = useState(true);
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    let active = true;
    const finish = () => {
      if (!active) return;
      active = false;
      clearTimeout(timeout);
      setVisible(false);
    };
    const timeout = setTimeout(finish, 900);
    const animation = Animated.timing(progress, {
      toValue: 1, duration: 640, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web',
    });
    function start(reduced: boolean) {
      if (!active) return;
      if (reduced !== false) finish();
      else animation.start(({ finished }) => { if (finished) finish(); });
    }
    if (Platform.OS === 'web') start(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true);
    else void AccessibilityInfo.isReduceMotionEnabled().then(start).catch(finish);
    return () => {
      active = false;
      clearTimeout(timeout);
      animation.stop();
    };
  }, [progress]);

  if (!visible) return null;
  const opacity = progress.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 1, 0] });
  const scale = progress.interpolate({ inputRange: [0, 0.36, 0.58, 1], outputRange: [0.84, 1.08, 1, 1] });
  return (
    <Animated.View pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { opacity, zIndex: 100 }]}>
      <View className="ap-sunrise flex-1 items-center justify-center gap-3 bg-linen">
        <View className="h-28 w-28 items-center justify-center">
          <Animated.View style={[StyleSheet.absoluteFill, {
            backgroundColor: '#99e5ca', borderRadius: 56,
            opacity: progress.interpolate({ inputRange: [0, 0.8], outputRange: [0.8, 0], extrapolate: 'clamp' }),
            transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.6] }) }],
          }]} />
          <Animated.Image source={require('../assets/favicon.png')} style={{ width: 80, height: 80, transform: [{ scale }] }} />
        </View>
        <Heading className="text-3xl text-ink">AlagaPass</Heading>
      </View>
    </Animated.View>
  );
}
