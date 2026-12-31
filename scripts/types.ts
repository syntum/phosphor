import type { IconEntry, IconStyle } from '@phosphor-icons/core';

import type { WeightDefinition } from '../src/core/types';

export type IconDefinition = {
  literal: string;
  parsed: WeightDefinition;
  svg: string;
  weight: IconStyle;
};

export type ReadSvg = (icon: IconEntry, weight: IconStyle, path: string) => string;

export type ListFilesOptions = {
  filter?: (relativePath: string) => boolean;
  ignoreDirectory?: (directoryName: string) => boolean;
  withRoot?: boolean;
};

export type RenamePackageOptions = {
  repo?: string;
};

export type CliRenameArgs = {
  name: string;
  repo?: string;
};

export type FileUpdate = {
  target: string;
  text: string;
};

export type ExampleFileUpdate = FileUpdate & {
  original: string;
  path: string;
};
