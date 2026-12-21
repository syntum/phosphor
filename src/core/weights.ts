import type { ReactNode } from 'react';

import { hasOwn } from '../utils/guards.js';
import type { IconWeight, IconWeightSource, WeightResolver } from './types.js';

function isWeightMap(weights: IconWeightSource): weights is ReadonlyMap<IconWeight, ReactNode> {
  return (
    weights instanceof Map || (!hasOwn(weights, 'regular') && 'get' in weights && typeof weights.get === 'function')
  );
}

export function resolveWeightNode(weights: IconWeightSource): WeightResolver {
  if (isWeightMap(weights)) {
    return (weight): ReactNode => {
      const node = weights.get(weight);

      return node === undefined ? weights.get('regular') : node;
    };
  }

  return (weight, render) =>
    render(hasOwn(weights, weight) && weights[weight] !== undefined ? weights[weight] : weights.regular);
}
