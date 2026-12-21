import type { IconStyle } from '@phosphor-icons/core';

import type { WeightDefinition } from '../src/core/types';

export type IconDefinition = {
  literal: string;
  parsed: WeightDefinition;
  svg: string;
  weight: IconStyle;
};
