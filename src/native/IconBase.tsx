import type { ForwardedRef } from 'react';
import { G, Path, Svg } from 'react-native-svg';

import { createFixedIconFactory, createIconBase, createIconFactory } from '../core/factory.js';
import type { IconPathTuple, WeightResolver } from '../core/types.js';
import type {
  CreateIcon,
  CreateSingleWeightIcon,
  IconBaseComponent,
  IconBaseProps,
  ResolvedNativeIcon,
} from './types.js';
import { useNativeIcon } from './use-native-icon.js';

const CURRENT_COLOR = 'currentColor';

function renderNativeIcon(
  ref: ForwardedRef<Svg>,
  resolve: WeightResolver,
  { svgProps, mirror, weight, duotoneColor, duotoneOpacity, children }: ResolvedNativeIcon,
) {
  const primaryFill = svgProps.fill ?? CURRENT_COLOR;
  const renderPath = (item: string | IconPathTuple, index?: number) =>
    typeof item === 'string' ? (
      <Path key={index} d={item} fill={primaryFill} />
    ) : (
      <Path key={index} d={item[0]} fill={duotoneColor ?? primaryFill} opacity={duotoneOpacity ?? item[1]} />
    );

  const paths = resolve(weight, (definition) =>
    typeof definition === 'string' ? renderPath(definition) : definition.map(renderPath),
  );

  return (
    <Svg {...svgProps} ref={ref}>
      {mirror ? (
        <G transform={mirror}>
          {paths}
          {children}
        </G>
      ) : (
        paths
      )}
      {!mirror && children}
    </Svg>
  );
}

export const IconBase: IconBaseComponent = /*#__PURE__*/ createIconBase<Svg, IconBaseProps, ResolvedNativeIcon>(
  useNativeIcon,
  renderNativeIcon,
);

export const createIcon: CreateIcon = /*#__PURE__*/ createIconFactory(useNativeIcon, renderNativeIcon);

export const createSingleWeightIcon: CreateSingleWeightIcon = /*#__PURE__*/ createFixedIconFactory(
  useNativeIcon,
  renderNativeIcon,
);
