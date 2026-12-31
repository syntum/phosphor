import { useCallback, useEffect, useState } from 'react';
import { Animated, Platform } from 'react-native';

const PULSE_DURATION_MS = 700;

export const usePulseAnimation = () => {
  const [pulse] = useState(() => new Animated.Value(0));
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing) {
      return;
    }

    const createStep = (toValue: number) =>
      Animated.timing(pulse, {
        toValue,
        duration: PULSE_DURATION_MS,
        useNativeDriver: Platform.OS !== 'web',
      });

    const animation = Animated.loop(Animated.sequence([createStep(1), createStep(0)]));
    animation.start();

    return () => {
      animation.stop();
    };
  }, [playing, pulse]);

  const togglePlaying = useCallback(() => {
    setPlaying((state) => !state);
  }, []);

  const opacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.55, 1],
  });

  const scale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.85, 1.2],
  });

  return { opacity, playing, scale, togglePlaying };
};
