import * as nodeModule from 'node:module';

import type { NodeModuleWithHooks } from './types';

// Host test renderers treat strings as host components in both module formats.
export const Svg = 'Svg';
export const Path = 'Path';
export const G = 'G';

if (typeof Bun !== 'undefined') {
  Bun.plugin({
    name: 'native-hosts',
    setup(build) {
      build.module('react-native-svg', () => ({
        exports: { Svg, Path, G },
        loader: 'object',
      }));
      build.module('react-native', () => ({ exports: {}, loader: 'object' }));
    },
  });
} else {
  (nodeModule as unknown as NodeModuleWithHooks).registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === 'react-native-svg' || specifier === 'react-native') {
        return { url: import.meta.url, shortCircuit: true };
      }

      return nextResolve(specifier, context);
    },
  });
}
