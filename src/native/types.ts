import type { ReactNode } from 'react';
import type { Svg, SvgProps } from 'react-native-svg';

import type {
  IconComponent,
  IconFactory,
  IconWeight,
  IconWeightsProp,
  PhosphorIconProps,
  SingleWeightIconFactory,
} from '../core/types.js';

export type IconColor = NonNullable<SvgProps['color']>;

// Public under the same name on every platform: wrappers such as memo flatten IconProps into its named parts.
export type CrossPlatformProps = {
  className?: string | undefined;
};

export type IconProps = Omit<SvgProps, 'color' | 'weight' | 'title'> &
  PhosphorIconProps<IconColor> &
  CrossPlatformProps;

export type Icon = IconComponent<Svg, IconProps>;

export type IconBaseProps = IconProps & IconWeightsProp;

export type IconBaseComponent = IconComponent<Svg, IconBaseProps>;

export type CreateIcon = IconFactory<Svg, IconProps>;

export type CreateSingleWeightIcon = SingleWeightIconFactory<Svg, IconProps>;

export type NativeWebCompatProps = {
  xmlns?: string | undefined;
};

export type NativeIconInput = IconProps & NativeWebCompatProps;

export type MutableProps<TProps> = {
  -readonly [K in keyof TProps]: TProps[K];
};

export type SplitNativeIconRest = MutableProps<Omit<NativeIconInput, 'alt' | 'size' | 'style' | 'title' | 'xmlns'>>;

export type SplitNativeIconProps = {
  label: string | undefined;
  rest: SplitNativeIconRest;
  style: SvgProps['style'];
};

export type ResolvedNativeIcon = {
  children: ReactNode;
  duotoneColor: IconColor | undefined;
  duotoneOpacity: number | undefined;
  mirror: string | undefined;
  svgProps: SvgProps;
  weight: IconWeight;
};
