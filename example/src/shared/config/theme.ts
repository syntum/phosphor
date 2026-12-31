import type { TextStyle } from 'react-native';
import { Platform } from 'react-native';

export const color = {
  pageBg: '#f4f6f2',
  surface: '#ffffff',
  controlBg: '#f1f4ef',
  pillBg: '#eef1ed',
  ink: '#192824',
  muted: '#586962',
  border: '#dfe5df',
  accent: '#d2f88e',
  white: '#ffffff',

  teal: '#0f8378',
  indigo: '#5851c6',
  rose: '#be123c',
  contextPrimary: '#0f766e',
  contextDuotone: '#14b8a6',
  amberDark: '#b45309',
  amber: '#d97706',
  amberLight: '#f59e0b',

  attachedBg: '#def8e9',
  attachedDot: '#169055',
  attachedText: '#0b6b40',
} as const;

export const breakpoint = {
  versionBadge: 370,
  compactGrid: 680,
  narrowLayout: 840,
} as const;

export const iconSize = {
  xs: 12,
  sm: 15,
  md: 32,
} as const;

export const opacity = {
  contextDuotone: 0.3,
  sparkleDuotone: 0.45,
} as const;

export const spacing = {
  xs: 6,
  sm: 10,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 32,
} as const;

export const radius = {
  dot: 4,
  sm: 7,
  md: 10,
  swatch: 12,
  logo: 13,
  card: 18,
  pill: 20,
} as const;

export const layout = {
  maxContentWidth: 1120,
  narrowPaddingTop: Platform.OS === 'android' ? 48 : 24,
  narrowPaddingBottom: 36,
  cardPaddingVertical: 18,
  examplesMarginTop: 14,
  controlInset: 3,
  glyphHeight: 42,
  gridHeadHeight: 36,
  gridCellHeight: 57,
  gridWeightWidth: 66,
  swatchSize: 23,
  sizeButtonWidth: 38,
  sizeButtonHeight: 28,
  pillHeight: 26,
  dotSize: 7,
  refSampleMinWidth: 152,
} as const;

export const fontFamily = {
  mono: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
} as const;

export const typography = {
  brand: {
    fontSize: 25,
    fontWeight: '700',
    letterSpacing: -1,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 16,
    letterSpacing: -0.3,
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
  },
  mono: {
    fontFamily: fontFamily.mono,
    fontSize: 13,
  },
  badge: {
    fontSize: 12,
    fontWeight: '600',
  },
  caption: {
    fontSize: 12,
    lineHeight: 26,
  },
} satisfies Record<string, TextStyle>;
