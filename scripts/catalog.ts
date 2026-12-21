import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, posix, resolve } from 'node:path';
import { IconStyle } from '@phosphor-icons/core';
import type { IconEntry } from '@phosphor-icons/core';

import { directories, icons, publicTypeExports, rootRuntimeExports, styles, weightRuntimeExports } from './config';
import type { IconDefinition } from './types';

const require = createRequire(import.meta.url);

const coreRoot = resolve(dirname(require.resolve('@phosphor-icons/core')), '..').replace(/\\/g, '/');

export const coreAssetsDir = posix.join(coreRoot, 'assets');

export function prepare(root: string) {
  for (const dir of directories) {
    mkdirSync(`${root}/${dir}`, { recursive: true });
  }
}

export function assetPath(icon: IconEntry, weight: IconStyle) {
  const suffix = weight === IconStyle.REGULAR ? '' : `-${weight}`;

  return `${coreAssetsDir}/${weight}/${icon.name}${suffix}.svg`;
}

export function readAsset(icon: IconEntry, weight: IconStyle) {
  return readFileSync(assetPath(icon, weight), 'utf8').trim();
}

function iconExports({ pascal_name: name, alias }: IconEntry) {
  return [`${name}Icon`, name, ...(alias ? [`${alias.pascal_name}Icon`, alias.pascal_name] : [])];
}

function exportAssignments(icon: IconEntry) {
  return iconExports(icon)
    .map((key) => `exports.${key} = `)
    .join('');
}

export function component(icon: IconEntry, definition?: IconDefinition, format: 'esm' | 'cjs' = 'esm') {
  const { pascal_name: name, alias } = icon;
  const factory = definition ? 'createSingleWeightIcon' : 'createIcon';
  const args = definition ? `${definition.literal}, "${definition.weight}", "${name}"` : `"${name}", weights`;

  if (format === 'cjs') {
    const lines = [
      `const { ${factory} } = require("../lib/IconBase.js");`,
      ...(definition ? [] : [`const { weights } = require("../defs/${name}.js");`]),
      `${exportAssignments(icon)}exports.default = ${factory}(${args});`,
    ];

    return `${lines.join('\n')}\n`;
  }

  const lines = [
    `import { ${factory} } from "../lib/IconBase.js";`,
    ...(definition ? [] : [`import { weights } from "../defs/${name}.js";`]),
    '',
    `export const ${name}Icon = /*#__PURE__*/ ${factory}(${args});`,
    `export const ${name} = ${name}Icon;`,
    ...(alias ? [`export { ${name}Icon as ${alias.pascal_name}Icon, ${name}Icon as ${alias.pascal_name} };`] : []),
    `export default ${name}Icon;`,
  ];

  return `${lines.join('\n')}\n`;
}

function formatDefinitionExpression(
  definition: IconDefinition,
  seenPaths: Map<string, IconStyle>,
  sharedWeights: Set<IconStyle>,
): string {
  const { parsed, weight, literal } = definition;

  if (typeof parsed === 'string') {
    const existing = seenPaths.get(parsed);

    if (existing !== undefined) {
      sharedWeights.add(existing);

      return existing;
    }

    seenPaths.set(parsed, weight);

    return literal;
  }

  const items = parsed.map((item) => {
    if (typeof item === 'string') {
      const existing = seenPaths.get(item);

      if (existing !== undefined) {
        sharedWeights.add(existing);

        return existing;
      }

      return JSON.stringify(item);
    }

    const [d, opacity] = item;
    const existing = seenPaths.get(d);

    if (existing !== undefined) {
      sharedWeights.add(existing);
    }

    return `[${existing ?? JSON.stringify(d)}, ${JSON.stringify(opacity)}]`;
  });

  return `[${items.join(', ')}]`;
}

export function definitionsModule(definitions: readonly IconDefinition[], format: 'esm' | 'cjs') {
  const seenPaths = new Map<string, IconStyle>();
  const sharedWeights = new Set<IconStyle>();
  const entries = definitions.map((definition) => ({
    weight: definition.weight,
    expression: formatDefinitionExpression(definition, seenPaths, sharedWeights),
  }));
  // Use `let` for shared path bindings so minifiers keep one string literal instead of constant-folding duplicates.
  const declarations = entries
    .map(({ weight, expression }) => {
      const keyword = sharedWeights.has(weight) ? 'let' : 'const';

      return format === 'cjs'
        ? `${keyword} ${weight} = exports.${weight} = ${expression};\n`
        : `export ${keyword} ${weight} = ${expression};\n`;
    })
    .join('');
  const weights = `{ ${styles.join(', ')} }`;

  return declarations + (format === 'cjs' ? `exports.weights = ${weights};\n` : `export const weights = ${weights};\n`);
}

export function aliasProxy(name: string, alias: string, format: 'esm' | 'cjs' = 'esm') {
  if (format === 'cjs') {
    return `exports.${alias}Icon = exports.${alias} = exports.default = require("./${name}.js").default;\n`;
  }

  return `export { ${alias}Icon, ${alias}, default } from "./${name}.js";\n`;
}

export function barrel(weight?: IconStyle, format: 'ts' | 'esm' | 'cjs' = 'ts') {
  const lib = weight ? '../lib' : './lib';
  const values = (weight ? weightRuntimeExports : rootRuntimeExports).join(', ');

  if (format === 'cjs') {
    const library = weight
      ? 'exports.IconContext = require("../lib/index.js").IconContext;'
      : 'Object.assign(exports, require("./lib/index.js"));';
    const helper =
      'function lazy(load, names) {\n  let value;\n  const get = () => (value ??= load());\n  for (const name of names) {\n    Object.defineProperty(exports, name, { enumerable: true, configurable: true, get });\n  }\n}\n';

    return `${library}\n${helper}${icons
      .map(
        (icon) =>
          `lazy(() => require("./${weight ? '' : 'icons/'}${icon.pascal_name}.js").default, ${JSON.stringify(iconExports(icon))});\n`,
      )
      .join('')}`;
  }

  return `export { ${values} } from "${lib}/index.js";\n${
    format === 'ts' ? `export type { ${publicTypeExports.join(', ')} } from "${lib}/types.js";\n` : ''
  }${icons
    .map(
      (icon) =>
        `export { ${iconExports(icon).join(', ')} } from "./${weight ? '' : 'icons/'}${icon.pascal_name}.js";\n`,
    )
    .join('')}`;
}
