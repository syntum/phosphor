import { IconStyle } from '@phosphor-icons/core';
import type { IconEntry } from '@phosphor-icons/core';

import type { WeightDefinition } from '../src/core/types';
import { assetPath, readAsset } from './catalog';
import { coreAssetsDir } from './core/assets';
import { reservedNameExports } from './core/exports';
import { weights } from './core/weights';
import { icons } from './icons';
import { parseSvg } from './svg';
import type { IconDefinition, ReadSvg } from './types';
import { listFiles } from './utils/fs';
import { kebabToPascal } from './utils/string';

const DUOTONE_OPACITY = 0.2;

const upstreamSingleLayerDuotoneNames = new Set(['cell-signal-none', 'wifi-none']);

function assertWeightLayerContract(icon: IconEntry, weight: IconStyle, parsed: WeightDefinition, path: string) {
  if (weight !== IconStyle.DUOTONE) {
    if (typeof parsed !== 'string') {
      for (const item of parsed) {
        if (typeof item !== 'string') {
          throw new Error(`${path}: opacity is forbidden in ${weight} weight`);
        }
      }
    }

    return;
  }

  if (typeof parsed === 'string' && upstreamSingleLayerDuotoneNames.has(icon.name)) {
    return;
  }

  const validDuotone =
    Array.isArray(parsed) &&
    parsed.length === 2 &&
    Array.isArray(parsed[0]) &&
    parsed[0][1] === DUOTONE_OPACITY &&
    typeof parsed[1] === 'string';

  if (!validDuotone) {
    throw new Error(`${path}: duotone weight must contain [d, 0.2] followed by an opaque foreground path`);
  }
}

export function validate(
  entries: readonly IconEntry[],
  assets: readonly string[],
  readSvg: ReadSvg = (icon, weight) => readAsset(icon, weight),
): IconDefinition[][] {
  const files = new Set(assets);
  const names = new Set<string>(reservedNameExports);

  const definitions = entries.map((icon) => {
    const pairs: [kebab: string, pascal: string][] = [
      [icon.name, icon.pascal_name],
      ...(icon.alias ? ([[icon.alias.name, icon.alias.pascal_name]] as [string, string][]) : []),
    ];

    for (const [kebab, pascal] of pairs) {
      const expectedPascal = kebabToPascal(kebab);
      const bare = pascal.toLowerCase();
      const suffixed = `${bare}icon`;

      if (
        !/^[A-Z][a-zA-Z0-9]*$/.test(pascal) ||
        !expectedPascal ||
        expectedPascal !== pascal ||
        names.has(bare) ||
        names.has(suffixed)
      ) {
        throw new Error(`Invalid or duplicate icon name: ${pascal} (${kebab})`);
      }

      names.add(bare);
      names.add(suffixed);
    }

    return weights.map((weight) => {
      const path = assetPath(icon, weight);

      if (!files.delete(path)) {
        throw new Error(`Missing or duplicate SVG: ${path}`);
      }

      const svg = readSvg(icon, weight, path);
      const parsed = parseSvg(svg, path);
      assertWeightLayerContract(icon, weight, parsed, path);

      return { weight, svg, parsed, literal: JSON.stringify(parsed) };
    });
  });

  if (files.size) {
    throw new Error(`Unmapped SVG: ${files.values().next().value}`);
  }

  return definitions;
}

export function collectDefinitions(): IconDefinition[][] {
  const assets = listFiles(coreAssetsDir, {
    filter: (path) => /\.svg$/i.test(path),
    withRoot: true,
  });

  return validate(icons, assets);
}
