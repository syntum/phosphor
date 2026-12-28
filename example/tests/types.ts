import type { ReactNode } from 'react';

export type ActEnvironmentFlag = {
  IS_REACT_ACT_ENVIRONMENT?: boolean;
};

export type ActGlobal = typeof globalThis & ActEnvironmentFlag;

export type ChildrenProp = {
  children?: ReactNode;
};

export type HostProps = Record<string, unknown> & ChildrenProp;

export type InterpolationConfig = {
  inputRange: readonly number[];
  outputRange: readonly (number | string)[];
};

export type AnimationHandle = {
  start: () => void;
  stop: () => void;
};

export type ColorNormalizer = (color: unknown) => unknown;

export type SolidBrush = {
  payload: number;
  type: number;
};

export type SelectionState = {
  selected: boolean;
};

// What the showcase test reads from the Pressable host of a picker option.
export type PickerOptionProps = {
  accessibilityLabel?: string;
  accessibilityState?: SelectionState;
  'aria-pressed'?: boolean;
  onPress?: () => void;
};
