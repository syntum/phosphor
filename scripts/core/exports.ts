const internalCoreTypeExports = ['IconFactory', 'IconRenderer', 'SingleWeightIconFactory', 'WeightResolver'] as const;

const publicCoreTypeExports = [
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

export const coreTypeExports = [...publicCoreTypeExports, ...internalCoreTypeExports].sort();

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

export const publicTypeExports = [...publicCoreTypeExports, ...publicPlatformTypeExports].sort();

export const rootRuntimeExports = ['createIcon', 'createSingleWeightIcon', 'IconBase', 'IconContext'] as const;

export const reservedNameExports = ['default', 'index', ...rootRuntimeExports, ...publicTypeExports].map((name) =>
  name.toLowerCase(),
);

export const weightRuntimeExports = ['IconContext'] as const;
