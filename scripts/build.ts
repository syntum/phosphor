import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { IconStyle } from '@phosphor-icons/core';
import type { IconEntry } from '@phosphor-icons/core';

import { aliasProxy, barrel, component, definitionsModule, prepare } from './catalog';
import { coreTypeExports, publicPlatformTypeExports } from './core/exports';
import { weights } from './core/weights';
import { icons } from './icons';
import type { IconDefinition } from './types';
import { toPosixPath } from './utils/fs';
import { collectDefinitions } from './validate';

const CJS_HEADER = '"use strict";\nObject.defineProperty(exports, "__esModule", { value: true });\n';
const formats = ['esm', 'cjs'] as const;
const renderers = ['src/web/IconBase.tsx', 'src/native/IconBase.tsx'];

async function compileLibTypes() {
  const dtsResult = await Bun.build({
    entrypoints: ['src/index.ts', ...renderers, 'src/web/types.ts', 'src/native/types.ts'],
    root: 'src',
    external: ['*'],
    dts: true,
  });

  if (!dtsResult.success || dtsResult.logs.length) {
    throw new AggregateError(dtsResult.logs, 'Failed to emit declarations');
  }

  const declarations = dtsResult.outputs.filter((output) => output.kind === 'declaration');

  if (declarations.length < 23) {
    throw new Error(`Expected at least 23 declarations, received ${declarations.length}`);
  }

  for (const output of declarations) {
    const raw = await output.text();
    const relPath = toPosixPath(output.path);
    const contents =
      relPath === 'index.d.ts' || relPath.startsWith('context/')
        ? raw
            .replace(/(["'])(?:\.\.|\.)\/web\/IconBase\.js\1/g, '"#renderer"')
            .replace(/(["'])(?:\.\.|\.)\/web\/types\.js\1/g, '"#platform-types"')
        : raw;

    for (const format of formats) {
      const target = `dist/${format}/lib/${relPath}`;
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, contents);
    }
  }
}

async function compileLib(format: 'esm' | 'cjs') {
  const result = await Bun.build({
    entrypoints: [
      'src/index.ts',
      'src/utils/css.ts',
      'src/utils/guards.ts',
      'src/utils/object.ts',
      'src/utils/string.ts',
      'src/utils/svg.ts',
      'src/core/instance.ts',
      'src/core/props.ts',
      'src/core/weights.ts',
      'src/core/factory.ts',
      'src/context/config.ts',
      'src/context/create.ts',
      'src/context/resolve.ts',
      'src/context/icon-context.ts',
      'src/context/use-icon-context.ts',
      'src/web/use-web-icon.ts',
      'src/native/use-native-icon.ts',
      ...renderers,
    ],
    root: 'src',
    outdir: `dist/${format}/lib`,
    format,
    minify: false,
    external: ['*'],
    plugins: [
      {
        name: 'preserve-relative-imports',
        setup(build) {
          build.onResolve({ filter: /^\.\/web\/IconBase\.js$/ }, ({ importer }) => ({
            path: toPosixPath(importer).endsWith('/src/index.ts') ? './IconBase.js' : './web/IconBase.js',
            external: true,
          }));
          build.onResolve({ filter: /^\./ }, ({ path }) => ({
            path,
            external: true,
          }));
        },
      },
    ],
  });

  if (!result.success || result.logs.length) {
    throw new AggregateError(result.logs, `Failed to build ${format}`);
  }
}

async function writeIcon(icon: IconEntry, definitions: readonly IconDefinition[]) {
  const { pascal_name: name, alias } = icon;
  const files = new Map<string, string>();
  const regular = definitions.find((item) => item.weight === IconStyle.REGULAR);

  if (!regular) {
    throw new Error(`Missing regular weight for ${name}`);
  }

  const previewSvg = regular.svg.replace(
    /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 256 256"(?: fill="currentColor")?>/,
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 256 256" fill="#888">',
  );
  const preview = ` * @preview ![${name}](data:image/svg+xml;base64,${Buffer.from(previewSvg).toString('base64')})\n`;

  for (const format of formats) {
    const header = format === 'cjs' ? CJS_HEADER : '';
    files.set(`dist/${format}/defs/${name}.js`, header + definitionsModule(definitions, format));

    for (const definition of [undefined, ...definitions]) {
      const weight = definition?.weight;
      const dir = `dist/${format}/${weight ?? 'icons'}`;
      const docs = format === 'esm' && !weight ? `/**\n${preview} */\n` : '';
      files.set(`${dir}/${name}.js`, header + component(icon, definition, format));
      files.set(
        `${dir}/${name}.d.ts`,
        `import type { Icon } from "../lib/index.js";
${docs}export declare const ${name}Icon: Icon;
export { ${name}Icon as ${name}${alias ? `, ${name}Icon as ${alias.pascal_name}Icon, ${name}Icon as ${alias.pascal_name}` : ''} };
export default ${name}Icon;
`,
      );

      if (alias) {
        const key = alias.pascal_name;
        files.set(`${dir}/${key}.d.ts`, aliasProxy(name, key));
        files.set(`${dir}/${key}.js`, header + aliasProxy(name, key, format));
      }
    }
  }

  // Keep parallel writes bounded to the files of one icon.
  await Promise.all(Array.from(files, ([path, contents]) => writeFile(path, contents)));
}

function writeBarrels() {
  for (const weight of [undefined, ...weights]) {
    const path = weight ? `${weight}/index` : 'index';
    const types = barrel(weight);

    for (const format of formats) {
      const header = format === 'cjs' ? CJS_HEADER : '';
      writeFileSync(`dist/${format}/${path}.js`, header + barrel(weight, format));
      writeFileSync(`dist/${format}/${path}.d.ts`, types);
    }
  }
}

function writePlatformEntries(format: 'esm' | 'cjs') {
  const outdir = `dist/${format}`;
  const esm = format === 'esm';
  const pkg = {
    type: esm ? 'module' : 'commonjs',
    sideEffects: false,
    imports: {
      '#renderer': {
        'react-native': {
          types: './lib/native/IconBase.d.ts',
          default: './lib/native/IconBase.js',
        },
        default: {
          types: './lib/web/IconBase.d.ts',
          default: './lib/web/IconBase.js',
        },
      },
      '#platform-types': {
        'react-native': './lib/native/types.d.ts',
        default: './lib/web/types.d.ts',
      },
    },
    'react-native': {
      './lib/IconBase.js': './lib/native/IconBase.js',
    },
  };
  const reexport = (target: string) => `export * from "${target}";\n`;
  const requireEntry = (target: string) => `"use strict";\nmodule.exports = require("${target}");\n`;
  const runtime = esm ? reexport : requireEntry;

  const coreTypes = coreTypeExports.join(', ');
  const platformTypes = publicPlatformTypeExports.join(', ');

  mkdirSync(`${outdir}/ssr`, { recursive: true });
  writeFileSync(`${outdir}/ssr/index.js`, runtime('../index.js'));
  writeFileSync(`${outdir}/ssr/index.d.ts`, reexport('../index.js'));
  writeFileSync(`${outdir}/lib/IconBase.js`, runtime('#renderer'));
  writeFileSync(
    `${outdir}/lib/types.d.ts`,
    `export type { ${coreTypes} } from "./core/types.js";\nexport type { ${platformTypes} } from "#platform-types";\n`,
  );
  writeFileSync(`${outdir}/package.json`, `${JSON.stringify(pkg, null, 2)}\n`);
}

const definitions = collectDefinitions();

rmSync('dist', { recursive: true, force: true });

for (const format of formats) {
  prepare(`dist/${format}`);
}

await Promise.all([compileLibTypes(), compileLib('esm'), compileLib('cjs')]);

for (let i = 0; i < icons.length; i += 12) {
  await Promise.all(icons.slice(i, i + 12).map((icon, offset) => writeIcon(icon, definitions[i + offset])));
}

writeBarrels();
writePlatformEntries('esm');
writePlatformEntries('cjs');
console.info(`Built ${icons.length} icons in ESM, CommonJS and declarations.`);
