import { readdirSync } from 'node:fs';
import type { IconEntry } from '@phosphor-icons/core';

import { assetPath, coreAssetsDir, readAsset } from './catalog';
import { icons, publicTypeExports, rootRuntimeExports, styles } from './config';
import { parseSvg } from './svg';
import type { IconDefinition } from './types';

const reservedExportNames = [
  'default',
  'index',
  ...rootRuntimeExports.map((name) => name.toLowerCase()),
  ...publicTypeExports.map((name) => name.toLowerCase()),
];

export function validate(entries: readonly IconEntry[], assets: readonly string[]): IconDefinition[][] {
  const files = new Set(assets);
  const names = new Set<string>(reservedExportNames);

  const definitions = entries.map((icon) => {
    for (const name of [icon.pascal_name, icon.alias?.pascal_name]) {
      if (name === undefined) {
        continue;
      }

      const bare = name.toLowerCase();
      const suffixed = `${bare}icon`;

      if (!/^[A-Z][a-zA-Z0-9]*$/.test(name) || names.has(bare) || names.has(suffixed)) {
        throw new Error(`Invalid or duplicate icon name: ${name}`);
      }

      names.add(bare);
      names.add(suffixed);
    }

    return styles.map((weight) => {
      const path = assetPath(icon, weight);

      if (!files.delete(path)) {
        throw new Error(`Missing or duplicate SVG: ${path}`);
      }

      const svg = readAsset(icon, weight);
      const parsed = parseSvg(svg, path);

      return { weight, svg, parsed, literal: JSON.stringify(parsed) };
    });
  });

  if (files.size) {
    throw new Error(`Unmapped SVG: ${files.values().next().value}`);
  }

  return definitions;
}

export function collectDefinitions(): IconDefinition[][] {
  const assets = readdirSync(coreAssetsDir, {
    recursive: true,
    encoding: 'utf8',
  })
    .filter((path) => /\.svg$/i.test(path))
    .map((path) => `${coreAssetsDir}/${path.replace(/\\/g, '/')}`);

  return validate(icons, assets);
}
