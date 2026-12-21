import { icons as $icons, IconStyle } from '@phosphor-icons/core';
import type { IconEntry } from '@phosphor-icons/core';

export const icons: readonly IconEntry[] = $icons;

export const styles = [
  IconStyle.THIN,
  IconStyle.LIGHT,
  IconStyle.REGULAR,
  IconStyle.BOLD,
  IconStyle.FILL,
  IconStyle.DUOTONE,
];

export const directories = ['defs', 'icons', ...styles];

export const rootRuntimeExports = ['IconContext', 'IconBase', 'createIcon', 'createSingleWeightIcon'] as const;

export const weightRuntimeExports = ['IconContext'] as const;

export const publicCoreTypeExports = [
  'IconComponent',
  'IconPathTuple',
  'IconTransformItem',
  'IconWeight',
  'IconWeights',
  'IconWeightSource',
  'IconWeightsProp',
  'PhosphorIconProps',
  'WeightDefinition',
] as const;

export const internalCoreTypeExports = [
  'IconFactory',
  'IconRenderer',
  'SingleWeightIconFactory',
  'WeightResolver',
] as const;

export const publicPlatformTypeExports = [
  'CreateIcon',
  'CreateSingleWeightIcon',
  'CrossPlatformProps',
  'Icon',
  'IconBaseComponent',
  'IconBaseProps',
  'IconColor',
  'IconProps',
] as const;

export const publicTypeExports = [...publicCoreTypeExports, ...publicPlatformTypeExports] as const;
