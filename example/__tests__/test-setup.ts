import { createRequire } from 'node:module';
import { createElement } from 'react';

import type { ActGlobal, AnimationHandle, ColorNormalizer, HostProps, InterpolationConfig } from './types';

const actGlobal: ActGlobal = globalThis;
actGlobal.IS_REACT_ACT_ENVIRONMENT = true;

const require = createRequire(import.meta.url);

// React Native's own color parser, installed with react-native.
const normalizeColor = require('@react-native/normalize-colors') as ColorNormalizer;

function StatusBar(props: HostProps) {
  return createElement('ExpoStatusBar', props);
}

function createHost(tag: string) {
  return function Host(props: HostProps) {
    return createElement(tag, props, props.children);
  };
}

class AnimatedValue {
  readonly value: number;

  constructor(initial: number) {
    this.value = initial;
  }

  interpolate(config: InterpolationConfig) {
    return config.outputRange[0];
  }
}

const animationHandle: AnimationHandle = {
  start: () => undefined,
  stop: () => undefined,
};

const Animated = {
  Value: AnimatedValue,
  createAnimatedComponent: <T>(Target: T): T => Target,
  loop: () => animationHandle,
  sequence: () => animationHandle,
  timing: () => animationHandle,
};

const Platform = {
  OS: 'ios',
  select: <T>(spec: Record<string, T | undefined>) => spec.ios ?? spec.default,
};

function flattenStyle(style: unknown, target: Record<string, unknown> = {}): Record<string, unknown> | undefined {
  if (Array.isArray(style)) {
    for (const item of style) {
      flattenStyle(item, target);
    }
  } else if (style && typeof style === 'object') {
    Object.assign(target, style);
  }

  return style ? target : undefined;
}

const StyleSheet = {
  create: <T extends Record<string, unknown>>(value: T): T => value,
  flatten: flattenStyle,
};

// The handler names of a real PanResponder. react-native-svg reads them once to know which props are gestures.
const responderHandlers = [
  'onStartShouldSetResponder',
  'onMoveShouldSetResponder',
  'onStartShouldSetResponderCapture',
  'onMoveShouldSetResponderCapture',
  'onResponderGrant',
  'onResponderReject',
  'onResponderRelease',
  'onResponderStart',
  'onResponderMove',
  'onResponderEnd',
  'onResponderTerminate',
  'onResponderTerminationRequest',
];

const PanResponder = {
  create: () => ({ panHandlers: Object.fromEntries(responderHandlers.map((name) => [name, () => false])) }),
};

// react-native-svg reaches its native modules only from imperative calls such as toDataURL.
const TurboModuleRegistry = {
  get: () => null,
  getEnforcing: () => ({}),
};

const Image = {
  resolveAssetSource: (source: unknown) => source,
};

// react-native-svg declares every native view through codegen. The view name serves as the host element type.
function codegenNativeComponent(name: string) {
  return name;
}

// The conversion React Native applies on iOS: the parser returns 0xrrggbbaa and native views take 0xaarrggbb.
function processColor(color: unknown) {
  if (color === undefined || color === null) {
    return color;
  }

  const normalized = normalizeColor(color);

  if (typeof normalized !== 'number') {
    return undefined;
  }

  return ((normalized << 24) | (normalized >>> 8)) >>> 0;
}

const View = createHost('View');
const Text = createHost('Text');
const ScrollView = createHost('ScrollView');
const Pressable = createHost('Pressable');
const useWindowDimensions = () => ({ width: 1024, height: 768, scale: 2, fontScale: 1 });

// Only React Native and Expo are replaced. react-native-svg is the real package, so the icons go through
// its own prop handling down to the native view props.
Bun.plugin({
  name: 'example-native-hosts',
  setup(build) {
    build.module('expo-status-bar', () => ({
      exports: { StatusBar },
      loader: 'object',
    }));
    build.module('react-native', () => ({
      exports: {
        Animated,
        Image,
        PanResponder,
        Platform,
        Pressable,
        ScrollView,
        StyleSheet,
        Text,
        TurboModuleRegistry,
        View,
        codegenNativeComponent,
        findNodeHandle: () => null,
        processColor,
        useWindowDimensions,
      },
      loader: 'object',
    }));
  },
});
