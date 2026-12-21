import type {
  ForwardedRef,
  ForwardRefExoticComponent,
  PropsWithoutRef,
  ReactElement,
  ReactNode,
  RefAttributes,
} from 'react';

export type IconWeight = 'thin' | 'light' | 'regular' | 'bold' | 'fill' | 'duotone';

export type IconPathTuple = readonly [d: string, opacity: number];

export type IconTransformItem = Readonly<Record<string, unknown>>;

export type WeightDefinition = string | readonly (string | IconPathTuple)[];

export type IconWeights = Readonly<Record<IconWeight, WeightDefinition>>;

export type IconWeightSource = IconWeights | ReadonlyMap<IconWeight, ReactNode>;

export type IconWeightsProp = {
  weights: IconWeightSource;
};

export type PhosphorIconProps<TColor = string> = {
  alt?: string | undefined;
  color?: TColor | undefined;
  duotoneColor?: TColor | undefined;
  duotoneOpacity?: number | undefined;
  mirrored?: boolean | undefined;
  size?: string | number | undefined;
  title?: string | undefined;
  weight?: IconWeight | undefined;
};

export type WeightResolver = (weight: IconWeight, render: (definition: WeightDefinition) => ReactNode) => ReactNode;

export type IconComponent<TRef, TProps> = ForwardRefExoticComponent<PropsWithoutRef<TProps> & RefAttributes<TRef>>;

export type IconFactory<TRef, TProps> = (iconName: string, weights: IconWeights) => IconComponent<TRef, TProps>;

export type SingleWeightIconFactory<TRef, TProps> = (
  def: WeightDefinition,
  fixedWeight: IconWeight,
  iconName: string,
) => IconComponent<TRef, TProps>;

export type IconRenderer<TRef, TResolved> = (
  ref: ForwardedRef<TRef>,
  resolve: WeightResolver,
  resolved: TResolved,
) => ReactElement | null;
