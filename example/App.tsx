// Metro bundles every module a barrel re-exports, so each icon is imported from its own subpath.
import SparkleIcon from '@syntum/phosphor/duotone/Sparkle';
import StarIcon from '@syntum/phosphor/fill/Star';
import BellRingingIcon from '@syntum/phosphor/icons/BellRinging';
import CheckIcon from '@syntum/phosphor/icons/Check';
import CompassIcon from '@syntum/phosphor/icons/Compass';
import GearSixIcon from '@syntum/phosphor/icons/GearSix';
import HeartIcon from '@syntum/phosphor/icons/Heart';
import HouseIcon from '@syntum/phosphor/icons/House';
import LightningIcon from '@syntum/phosphor/icons/Lightning';
import PaperPlaneRightIcon from '@syntum/phosphor/icons/PaperPlaneRight';
import PauseIcon from '@syntum/phosphor/icons/Pause';
import PhosphorLogoIcon from '@syntum/phosphor/icons/PhosphorLogo';
import PlayIcon from '@syntum/phosphor/icons/Play';
import { ActivityIcon } from '@syntum/phosphor/icons/Pulse';
import RocketLaunchIcon from '@syntum/phosphor/icons/RocketLaunch';
import ShieldCheckIcon from '@syntum/phosphor/icons/ShieldCheck';
import { IconContext } from '@syntum/phosphor/lib';
import type { IconProps, IconWeight } from '@syntum/phosphor/lib';
import MapPinIcon from '@syntum/phosphor/regular/MapPin';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Svg } from 'react-native-svg';

import type { SampleProps } from './types';

const ink = '#192824';
const muted = '#586962';
const border = '#dfe5df';
const accent = '#d2f88e';
const weights: IconWeight[] = ['thin', 'light', 'regular', 'bold', 'fill', 'duotone'];
const samples = [
  ['House', HouseIcon],
  ['Heart', HeartIcon],
  ['Lightning', LightningIcon],
  ['Shield check', ShieldCheckIcon],
] as const;
const colors = { Ink: ink, Teal: '#0f8378', Indigo: '#5851c6', Rose: '#be123c' };
const provider: IconProps = {
  size: 32,
  color: '#0f766e',
  weight: 'duotone',
  duotoneColor: '#14b8a6',
  duotoneOpacity: 0.3,
};

const AnimatedHeart = Animated.createAnimatedComponent(HeartIcon);

// react-native-web implements no accessibilityState, so the Web reads the same state from aria-pressed.
function selectionProps(selected: boolean) {
  return { accessibilityState: { selected }, 'aria-pressed': selected };
}

function WeightGrid() {
  const compact = useWindowDimensions().width < 680;
  const [size, setSize] = useState(32);
  const [color, setColor] = useState(ink);

  return (
    <View style={styles.card}>
      <View style={styles.toolbar}>
        <Text style={styles.title}>Icon weights</Text>
        <View style={styles.controls}>
          {Object.entries(colors).map(([name, value]) => (
            <Pressable
              key={name}
              accessibilityRole='button'
              accessibilityLabel={name}
              {...selectionProps(value === color)}
              hitSlop={4}
              onPress={() => setColor(value)}
              style={[styles.swatch, { backgroundColor: value }]}
            >
              {color === value && <CheckIcon color='white' weight='bold' size={15} />}
            </Pressable>
          ))}
          <View style={styles.sizes}>
            {[24, 32, 40].map((value) => (
              <Pressable
                key={value}
                accessibilityRole='button'
                accessibilityLabel={`${value} pixels`}
                {...selectionProps(value === size)}
                onPress={() => setSize(value)}
                style={[styles.size, size === value && styles.active]}
              >
                <Text style={styles.label}>{value}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
      <View style={!compact && styles.row}>
        {!compact && (
          <View style={styles.rowLabels}>
            <View style={styles.columnHead} />
            {samples.map(([name]) => (
              <View key={name} style={styles.cell}>
                <Text style={styles.label}>{name}</Text>
              </View>
            ))}
          </View>
        )}
        {weights.map((weight) => (
          <View key={weight} style={compact ? styles.row : styles.column}>
            <View style={compact ? styles.weightLabel : styles.columnHead}>
              <Text style={[styles.label, styles.capitalize]}>{weight}</Text>
            </View>
            {samples.map(([name, Icon]) => (
              <View key={name} style={[styles.cell, compact && styles.column, styles.center]}>
                <Icon alt={`${name} ${weight}`} size={size} color={color} weight={weight} />
              </View>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

function Sample({ label, children }: SampleProps) {
  return (
    <View style={styles.sample}>
      <View style={styles.glyph}>{children}</View>
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}

function MotionAndRef() {
  const svgRef = useRef<Svg>(null);
  const [attached, setAttached] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [pulse] = useState(() => new Animated.Value(0));
  const Control = playing ? PauseIcon : PlayIcon;

  useEffect(() => {
    const element = svgRef.current;

    setAttached(
      Platform.OS === 'web'
        ? Boolean(
            element &&
            'nodeName' in element &&
            typeof element.nodeName === 'string' &&
            element.nodeName.toLowerCase() === 'svg',
          )
        : element instanceof Svg,
    );
  }, []);

  useEffect(() => {
    if (!playing) {
      return;
    }

    const timing = (toValue: number) =>
      Animated.timing(pulse, { toValue, duration: 700, useNativeDriver: Platform.OS !== 'web' });
    const animation = Animated.loop(Animated.sequence([timing(1), timing(0)]));

    animation.start();

    return () => animation.stop();
  }, [playing, pulse]);

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Animation & refs</Text>
      <View style={styles.examples}>
        <View style={styles.sample}>
          <View style={styles.glyph}>
            <AnimatedHeart
              size={32}
              color='#be123c'
              weight='fill'
              style={{
                opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }),
                transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.2] }) }],
              }}
            />
          </View>
          <Pressable
            accessibilityRole='button'
            accessibilityLabel={playing ? 'Pause animation' : 'Play animation'}
            onPress={() => setPlaying((value) => !value)}
            hitSlop={8}
            style={styles.pill}
          >
            <Control size={12} weight='fill' color={ink} />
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
    </View>
  );
}

export function App() {
  const { width } = useWindowDimensions();
  const narrow = width < 840;

  return (
    <ScrollView style={styles.page} contentInsetAdjustmentBehavior='automatic'>
      <StatusBar style='dark' />
      <View style={[styles.content, narrow && styles.narrow]}>
        <View style={styles.header}>
          <View style={styles.logo}>
            <PhosphorLogoIcon weight='fill' size={32} color={ink} />
          </View>
          <Text style={styles.brand}>Phosphor</Text>
          <Text style={styles.platform}>React Native</Text>
          <View style={styles.spacer} />
          {!narrow && <Text style={styles.package}>@syntum/phosphor</Text>}
          {width >= 370 && <Text style={styles.version}>v1.0.0</Text>}
        </View>
        <WeightGrid />
        <View style={[styles.group, !narrow && styles.row]}>
          <View style={styles.card}>
            <Text style={styles.title}>Subpaths & aliases</Text>
            <View style={styles.examples}>
              <Sample label='Default'>
                <RocketLaunchIcon size={32} color='#5851c6' />
              </Sample>
              <Sample label='Regular'>
                <MapPinIcon size={32} color={ink} />
              </Sample>
              <Sample label='Duotone'>
                <SparkleIcon size={32} color='#b45309' duotoneColor='#f59e0b' duotoneOpacity={0.45} />
              </Sample>
              <Sample label='Fill'>
                <StarIcon size={32} color='#d97706' />
              </Sample>
              <Sample label='Alias'>
                <ActivityIcon size={32} color='#be123c' />
              </Sample>
            </View>
          </View>
          <View style={styles.card}>
            <Text style={styles.title}>Icon context</Text>
            <View style={styles.examples}>
              <IconContext.Provider value={provider}>
                <Sample label='Compass'>
                  <CompassIcon />
                </Sample>
                <Sample label='Bell'>
                  <BellRingingIcon />
                </Sample>
                <Sample label='Gear'>
                  <GearSixIcon />
                </Sample>
                <Sample label='Override'>
                  <HeartIcon color='#be123c' weight='fill' />
                </Sample>
              </IconContext.Provider>
            </View>
          </View>
        </View>
        <View style={[styles.group, !narrow && styles.row]}>
          <View style={styles.card}>
            <Text style={styles.title}>Mirroring & transforms</Text>
            <View style={styles.examples}>
              <Sample label='Original'>
                <PaperPlaneRightIcon size={32} color={ink} />
              </Sample>
              <Sample label='Mirrored'>
                <PaperPlaneRightIcon size={32} color={ink} mirrored />
              </Sample>
              <Sample label='Mirrored -25°'>
                <PaperPlaneRightIcon size={32} color={ink} mirrored style={{ transform: [{ rotate: '-25deg' }] }} />
              </Sample>
            </View>
          </View>
          <MotionAndRef />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f4f6f2' },
  content: { width: '100%', maxWidth: 1120, alignSelf: 'center', padding: 32, gap: 16 },
  narrow: {
    paddingHorizontal: 12,
    paddingTop: Platform.OS === 'android' ? 48 : 24,
    paddingBottom: 36,
    gap: 12,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  logo: { backgroundColor: accent, padding: 6, borderRadius: 13 },
  brand: { color: ink, fontSize: 25, fontWeight: '700', letterSpacing: -1 },
  platform: { color: muted, fontSize: 16, letterSpacing: -0.3 },
  spacer: { flex: 1 },
  package: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    color: muted,
    fontSize: 13,
  },
  version: {
    backgroundColor: ink,
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    borderRadius: 7,
    paddingVertical: 5,
    paddingHorizontal: 9,
  },
  card: {
    width: '100%',
    flexShrink: 1,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: border,
    borderRadius: 18,
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  group: { gap: 16 },
  row: { flexDirection: 'row' },
  title: { color: ink, fontSize: 18, fontWeight: '600', letterSpacing: -0.4 },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 10,
  },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  swatch: {
    width: 23,
    height: 23,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sizes: {
    marginLeft: 6,
    padding: 3,
    backgroundColor: '#f1f4ef',
    borderRadius: 10,
    flexDirection: 'row',
  },
  size: { width: 38, height: 28, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  active: { backgroundColor: accent },
  label: { color: ink, fontSize: 13, fontWeight: '500' },
  capitalize: { textTransform: 'capitalize', color: muted },
  rowLabels: { width: '15%' },
  column: { flex: 1 },
  columnHead: { height: 36, alignItems: 'center', justifyContent: 'center' },
  weightLabel: { width: 66, justifyContent: 'center', borderTopWidth: 1, borderColor: border },
  cell: { height: 57, borderTopWidth: 1, borderColor: border, justifyContent: 'center' },
  center: { alignItems: 'center' },
  examples: { flexDirection: 'row', marginHorizontal: -10, marginTop: 14 },
  sample: { flex: 1, alignItems: 'center', gap: 6 },
  refSample: { minWidth: 152 },
  glyph: { height: 42, justifyContent: 'center' },
  caption: { fontSize: 12, lineHeight: 26, color: muted, textAlign: 'center' },
  pill: {
    backgroundColor: '#eef1ed',
    borderRadius: 20,
    paddingHorizontal: 10,
    height: 26,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  attached: { backgroundColor: '#def8e9' },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#169055' },
  success: { color: '#0b6b40' },
});
