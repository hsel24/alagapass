import { useEffect } from 'react';
import { AccessibilityInfo, Animated, Easing, View, useAnimatedValue } from 'react-native';

import type { IntroProps } from './Intro';

const delays = { brand: 0, copy: 65, art: 125, preview: 215 };

export function Intro({ stage, children, ...props }: IntroProps) {
  const progress = useAnimatedValue(0);
  useEffect(() => {
    let active = true;
    const animation = Animated.timing(progress, {
      toValue: 1, delay: delays[stage], duration: 450, easing: Easing.out(Easing.quad), useNativeDriver: true,
    });
    async function start() {
      const reduced = await AccessibilityInfo.isReduceMotionEnabled();
      if (active && reduced === false) animation.start();
    }
    void start().catch(() => { /* Keep content at rest if the preference is unavailable. */ });
    return () => { active = false; animation.stop(); };
  }, [progress, stage]);

  // Both ends are at rest so loading accessibility preferences never hides content.
  const transform = stage === 'brand'
    ? [{ scale: progress.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 1.04, 1] }) }]
    : [{ translateY: progress.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, -6, 0] }) }];
  return (
    <View {...props}>
      <Animated.View style={{ transform }}>{children}</Animated.View>
    </View>
  );
}
