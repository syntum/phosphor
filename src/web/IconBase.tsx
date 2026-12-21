import type { ForwardedRef } from 'react';

import { createFixedIconFactory, createIconBase, createIconFactory } from '../core/factory.js';
import type { IconPathTuple, WeightResolver } from '../core/types.js';
import type { CreateIcon, CreateSingleWeightIcon, IconBaseComponent, IconBaseProps, ResolvedWebIcon } from './types.js';
import { useWebIcon } from './use-web-icon.js';

function renderWebIcon(
  ref: ForwardedRef<SVGSVGElement>,
  resolve: WeightResolver,
  { svgProps, title, mirror, weight, duotoneColor, duotoneOpacity, children }: ResolvedWebIcon,
) {
  const renderPath = (item: string | IconPathTuple, index?: number) =>
    typeof item === 'string' ? (
      <path key={index} d={item} />
    ) : (
      <path key={index} d={item[0]} fill={duotoneColor} opacity={duotoneOpacity ?? item[1]} />
    );

  const paths = resolve(weight, (definition) =>
    typeof definition === 'string' ? renderPath(definition) : definition.map(renderPath),
  );

  return (
    <svg {...svgProps} ref={ref}>
      {title != null && <title>{title}</title>}
      {mirror ? (
        <g transform={mirror}>
          {paths}
          {children}
        </g>
      ) : (
        paths
      )}
      {!mirror && children}
    </svg>
  );
}

export const IconBase: IconBaseComponent = /*#__PURE__*/ createIconBase<SVGSVGElement, IconBaseProps, ResolvedWebIcon>(
  useWebIcon,
  renderWebIcon,
);

export const createIcon: CreateIcon = /*#__PURE__*/ createIconFactory(useWebIcon, renderWebIcon);

export const createSingleWeightIcon: CreateSingleWeightIcon = /*#__PURE__*/ createFixedIconFactory(
  useWebIcon,
  renderWebIcon,
);
