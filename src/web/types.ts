import type { MouseEventHandler, ReactNode, SVGProps } from 'react';

import type {
  IconComponent,
  IconFactory,
  IconTransformItem,
  IconWeight,
  IconWeightsProp,
  PhosphorIconProps,
  SingleWeightIconFactory,
} from '../core/types.js';

export type IconColor = string;

// Public under the same name on every platform: wrappers such as memo flatten IconProps into its named parts.
export type CrossPlatformProps = {
  'data-testid'?: string | undefined;
  testID?: string | undefined;
  accessibilityLabel?: string | undefined;
  accessibilityLabelledBy?: string | readonly string[] | undefined;
  accessible?: boolean | undefined;
  accessibilityRole?: string | undefined;
  accessibilityElementsHidden?: boolean | undefined;
  importantForAccessibility?: string | undefined;
  disabled?: boolean | undefined;
  onPress?: MouseEventHandler<SVGSVGElement> | undefined;
  transform?: string | readonly IconTransformItem[] | undefined;
};

export type IconProps = Omit<
  SVGProps<SVGSVGElement>,
  'color' | 'weight' | 'dangerouslySetInnerHTML' | 'ref' | 'key' | 'transform'
> &
  PhosphorIconProps<IconColor> &
  CrossPlatformProps;

export type Icon = IconComponent<SVGSVGElement, IconProps>;

export type IconBaseProps = IconProps & IconWeightsProp;

export type IconBaseComponent = IconComponent<SVGSVGElement, IconBaseProps>;

export type CreateIcon = IconFactory<SVGSVGElement, IconProps>;

export type CreateSingleWeightIcon = SingleWeightIconFactory<SVGSVGElement, IconProps>;

export type WebDefaults = {
  fill: string;
  height: string | number;
  viewBox: string;
  weight: IconWeight;
  width: string | number;
};

export type WebAnimatedExtraProps = {
  dangerouslySetInnerHTML?: unknown;
  accessibilityState?: unknown;
  accessibilityHint?: string | undefined;
  accessibilityValue?: unknown;
};

// Animated wrappers can pass additional native props at runtime.
export type WebIconInput = IconProps & WebAnimatedExtraProps;

export type WebNormalizedTransformProp = {
  transform?: string | undefined;
};

export type SplitWebIconProps = Omit<
  WebIconInput,
  | 'accessibilityHint'
  | 'accessibilityLabel'
  | 'accessibilityLabelledBy'
  | 'accessibilityRole'
  | 'accessibilityState'
  | 'accessibilityValue'
  | 'alt'
  | 'dangerouslySetInnerHTML'
  | 'size'
  | 'testID'
  | 'transform'
> &
  WebNormalizedTransformProp;

export type WebSvgRequiredProps = {
  fill: string;
};

export type WebSvgProps = SVGProps<SVGSVGElement> & WebSvgRequiredProps;

export type ResolvedWebIcon = {
  svgProps: WebSvgProps;
  title: string | undefined;
  mirror: string | undefined;
  weight: IconWeight;
  duotoneColor: IconColor | undefined;
  duotoneOpacity: number | undefined;
  children: ReactNode;
};
