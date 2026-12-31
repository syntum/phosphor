import HeartIcon from '@syntum/phosphor/icons/Heart';
import HouseIcon from '@syntum/phosphor/icons/House';
import PauseIcon from '@syntum/phosphor/icons/Pause';
import PlayIcon from '@syntum/phosphor/icons/Play';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { color, iconSize, layout, radius, spacing, typography } from '@/shared/config';
import { Card } from '@/shared/ui';

import { usePulseAnimation, useSvgRefStatus } from '../model';

const AnimatedHeart = Animated.createAnimatedComponent(HeartIcon);

export const MotionRefCard = () => {
  const { opacity, playing, scale, togglePlaying } = usePulseAnimation();
  const { attached, svgRef } = useSvgRefStatus();

  const ControlIcon = playing ? PauseIcon : PlayIcon;

  return (
    <Card title='Animation & refs'>
      <View style={styles.examples}>
        <View style={styles.sample}>
          <View style={styles.glyph}>
            <AnimatedHeart
              color={color.rose}
              size={iconSize.md}
              style={{ opacity, transform: [{ scale }] }}
              weight='fill'
            />
          </View>
          <Pressable
            accessibilityLabel={playing ? 'Pause animation' : 'Play animation'}
            accessibilityRole='button'
            hitSlop={8}
            onPress={togglePlaying}
            style={styles.pill}
          >
            <ControlIcon size={iconSize.xs} weight='fill' color={color.ink} />
            <Text style={styles.label}>{playing ? 'Pause' : 'Play'}</Text>
          </Pressable>
        </View>
        <View style={[styles.sample, styles.refSample]}>
          <View style={styles.glyph}>
            <HouseIcon ref={svgRef} alt='Home' />
          </View>
          <View style={[styles.pill, attached && styles.attached]}>
            {attached && <View style={styles.dot} />}
            <Text style={[styles.label, attached && styles.success]}>
              {attached ? 'SVG Ref: attached' : 'SVG Ref: pending'}
            </Text>
          </View>
        </View>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  attached: {
    backgroundColor: color.attachedBg,
  },
  dot: {
    backgroundColor: color.attachedDot,
    borderRadius: radius.dot,
    height: layout.dotSize,
    width: layout.dotSize,
  },
  examples: {
    flexDirection: 'row',
    marginHorizontal: -spacing.sm,
    marginTop: layout.examplesMarginTop,
  },
  glyph: {
    height: layout.glyphHeight,
    justifyContent: 'center',
  },
  label: {
    ...typography.label,
    color: color.ink,
  },
  pill: {
    alignItems: 'center',
    backgroundColor: color.pillBg,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: spacing.xs,
    height: layout.pillHeight,
    paddingHorizontal: spacing.sm,
  },
  sample: {
    alignItems: 'center',
    flex: 1,
    gap: spacing.xs,
  },
  success: {
    color: color.attachedText,
  },
  refSample: {
    minWidth: layout.refSampleMinWidth,
  },
});
