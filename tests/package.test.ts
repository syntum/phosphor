import { describe, expect, it } from 'bun:test';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, posix } from 'node:path';
import { icons as coreIcons, IconStyle } from '@phosphor-icons/core';

import { assetPath } from '../scripts/catalog';
import { coreAssetsDir } from '../scripts/core/assets';
import { publicTypeExports, rootRuntimeExports } from '../scripts/core/exports';
import { weights } from '../scripts/core/weights';
import { icons } from '../scripts/icons';
import { listFiles, toPosixPath } from '../scripts/utils/fs';
import { parseGitHubRepoSlug } from '../scripts/utils/github';
import { escapeRegExp } from '../scripts/utils/string';
import type { LazyBarrelMetrics, PackageManifest, WorkspaceManifest } from './types';

const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as PackageManifest;
const require = createRequire(import.meta.url);
const aliases = icons.flatMap((icon) => (icon.alias ? ([[icon.pascal_name, icon.alias.pascal_name]] as const) : []));
const weightCountWords: Readonly<Record<number, string>> = {
  6: 'six',
};

it('exposes the complete @phosphor-icons/core catalog in lexicographical order', () => {
  expect(coreIcons.length).toBeGreaterThan(0);
  expect(icons).toHaveLength(coreIcons.length);

  for (let index = 1; index < icons.length; index += 1) {
    expect(icons[index - 1].name < icons[index].name).toBe(true);
  }
});

it('keeps README, hero SVG banners and workspace manifests synchronized with package.json and catalog counts', () => {
  const readme = readFileSync('README.md', 'utf8');
  const exampleReadme = readFileSync('example/README.md', 'utf8');
  const heroDark = readFileSync('.github/hero-dark.svg', 'utf8');
  const heroLight = readFileSync('.github/hero-light.svg', 'utf8');
  const examplePkg = JSON.parse(readFileSync('example/package.json', 'utf8')) as WorkspaceManifest;
  const react18Pkg = JSON.parse(readFileSync('tests/react-18/package.json', 'utf8')) as WorkspaceManifest;

  const encodedName = encodeURIComponent(pkg.name);
  expect(readme).toMatch(new RegExp(`^# ${escapeRegExp(pkg.name)}$`, 'm'));
  expect(readme).toContain(`https://img.shields.io/npm/v/${encodedName}?`);
  expect(readme).toContain(`https://img.shields.io/npm/l/${encodedName}?`);
  expect(readme).toContain(`(https://www.npmjs.com/package/${pkg.name})`);
  expect(readme).toContain(`(https://www.npmjs.com/package/${pkg.name}#provenance)`);

  const formattedIconCount = icons.length.toLocaleString('en-US');
  const coreVersion = pkg.devDependencies['@phosphor-icons/core'].replace(/^[~^]/, '');
  const weightWord = weightCountWords[weights.length] ?? String(weights.length);
  expect(readme).toContain(`${formattedIconCount} universal`);
  expect(readme).toContain(`\`@phosphor-icons/core\` v${coreVersion}`);
  expect(readme).toContain(`${weightWord} weights`);

  for (const heroSvg of [heroDark, heroLight]) {
    expect(heroSvg).toMatch(new RegExp(`<text\\b[^>]*>${escapeRegExp(pkg.name)}</text>`));
    expect(heroSvg).toContain(`>${formattedIconCount} icons across ${weights.length} weights with<`);
  }

  const repoSlug = parseGitHubRepoSlug(pkg.repository);
  expect(repoSlug).not.toBeNull();
  expect(pkg.repository.url).toBe(`git+https://github.com/${repoSlug}.git`);
  expect(pkg.homepage).toBe(`https://github.com/${repoSlug}#readme`);
  expect(pkg.bugs.url).toBe(`https://github.com/${repoSlug}/issues`);
  expect(readme).toContain(`https://img.shields.io/github/actions/workflow/status/${repoSlug}/ci.yml?`);
  expect(readme).toContain(`(https://github.com/${repoSlug}/actions/workflows/ci.yml)`);
  expect(readme).toContain(`https://raw.githubusercontent.com/${repoSlug}/main/.github/hero-dark.svg`);
  expect(readme).toContain(`https://raw.githubusercontent.com/${repoSlug}/main/.github/hero-light.svg`);

  const bunMatch = /^bun@(\d+\.\d+\.\d+)$/.exec(pkg.packageManager);
  expect(bunMatch).not.toBeNull();
  const bunVersion = bunMatch![1];
  expect(examplePkg.packageManager).toBe(pkg.packageManager);
  expect(react18Pkg.packageManager).toBe(pkg.packageManager);
  expect(readme).toContain(`Use Bun ${bunVersion}+`);

  const reactFloor = pkg.peerDependencies.react.replace(/^>=/, '');
  const reactMajor = reactFloor.split('.')[0];
  const rnMajorMinor = pkg.peerDependencies['react-native'].replace(/^>=/, '').split('.').slice(0, 2).join('.');
  const rnsvgMajorMinor = pkg.peerDependencies['react-native-svg'].replace(/^>=/, '').split('.').slice(0, 2).join('.');
  expect(react18Pkg.dependencies?.react).toBe(reactFloor);
  expect(react18Pkg.dependencies?.['react-dom']).toBe(reactFloor);
  expect(readme).toContain(
    `Use React ${reactMajor}+, React Native ${rnMajorMinor}+ and \`react-native-svg\` ${rnsvgMajorMinor}+.`,
  );
  expect(readme).toContain(`on React ${reactFloor}.`);

  const expoMajor = /^[\^~]?(\d+)\./.exec(examplePkg.dependencies?.expo ?? '')?.[1];
  expect(expoMajor).toBeDefined();
  expect(exampleReadme).toContain(`Expo SDK ${expoMajor}`);
});

it('keeps generated icon modules out of src', () => {
  expect(readdirSync('src').sort()).toEqual(['context', 'core', 'index.ts', 'native', 'utils', 'web']);
});

it.each([
  ['utils', ['utils']],
  ['core', ['core', 'utils', 'react']],
  ['context', ['context', 'core', 'utils', 'web/types.js', 'react']],
  ['web', ['web', 'core', 'context', 'utils', 'react']],
  ['native', ['native', 'core', 'context', 'utils', 'react', 'react-native-svg']],
] satisfies [string, string[]][])('enforces the import boundaries of src/%s', (layer, allowed) => {
  const root = join('src', layer);
  const files = listFiles(root, { filter: (name) => /\.tsx?$/.test(name) });
  // Check source so type-only dependencies and re-exports are included.
  const imports = /\b(?:from\s*|import\s*(?:\(\s*)?|require\s*\(\s*)["']([^"']+)["']/g;

  for (const file of files) {
    const source = readFileSync(join(root, file), 'utf8');
    const path = posix.join(layer, file);

    for (const [, specifier] of source.matchAll(imports)) {
      const resolved = specifier.startsWith('.') ? posix.join(posix.dirname(path), specifier) : specifier;
      const dependency = specifier.startsWith('.') && !allowed.includes(resolved) ? resolved.split('/')[0] : resolved;

      expect(allowed, `${path} imports ${specifier}`).toContain(dependency);
    }
  }
});

describe.each(['bun', 'node'])('%s loader', (runtime) => {
  it.each(['web', 'react-server', 'react-native'])(
    'loads ESM and CommonJS with %s conditions',
    (mode) => {
      const args = mode === 'web' ? [] : [`--conditions=${mode}`];

      if (mode === 'react-native') {
        args.push(runtime === 'bun' ? '--preload' : '--import', './tests/register-rnsvg-mock.ts');
      }

      execFileSync(runtime, [...args, 'tests/load-package.ts', mode, JSON.stringify({ aliases, weights })], {
        stdio: 'pipe',
      });
    },
    60000,
  );
});

describe.each(['web', 'native'])('%s bundles', (mode) => {
  const native = mode === 'native';
  const sharedInputs = [
    'bundle-entry.js',
    `dist/esm/lib/${mode}/IconBase.js`,
    `dist/esm/lib/${mode}/use-${mode}-icon.js`,
    'dist/esm/lib/context/config.js',
    'dist/esm/lib/context/create.js',
    'dist/esm/lib/context/icon-context.js',
    'dist/esm/lib/context/resolve.js',
    'dist/esm/lib/context/use-icon-context.js',
    'dist/esm/lib/core/factory.js',
    'dist/esm/lib/core/instance.js',
    'dist/esm/lib/core/props.js',
    'dist/esm/lib/utils/guards.js',
    'dist/esm/lib/utils/svg.js',
    ...(native ? [] : ['dist/esm/lib/utils/css.js', 'dist/esm/lib/utils/object.js', 'dist/esm/lib/utils/string.js']),
  ];

  async function bundle(entry: string, symbol: string) {
    const result = await Bun.build({
      entrypoints: ['bundle-entry.js'],
      files: {
        'bundle-entry.js': `export { ${symbol} } from "${pkg.name}${entry}";`,
      },
      conditions: native ? ['react-native'] : [],
      target: 'browser',
      minify: true,
      format: 'esm',
      external: ['react', 'react/*', 'react-native', 'react-native-svg'],
      metafile: true,
    });

    expect(result.success).toBe(true);
    expect(result.logs).toEqual([]);
    expect(result.outputs).toHaveLength(1);

    return result;
  }

  it.each([
    ['', native ? 5850 : 7700],
    // Web also converts React Native accessibility roles and transforms to DOM props.
    ['/regular/House', native ? 4400 : 6250],
  ] as const)(
    'tree-shakes the package%s below %i bytes',
    async (entry, limit) => {
      const { outputs, metafile } = await bundle(entry, 'HouseIcon');
      const iconInputs =
        entry === ''
          ? ['dist/esm/lib/core/weights.js', 'dist/esm/index.js', 'dist/esm/icons/House.js', 'dist/esm/defs/House.js']
          : ['dist/esm/regular/House.js'];
      expect(Object.keys(metafile!.inputs).sort()).toEqual([...sharedInputs, ...iconInputs].sort());

      const text = await outputs[0].text();
      expect(outputs[0].size).toBeLessThan(limit);
      const secondary = readFileSync(`${coreAssetsDir}/duotone/house-duotone.svg`, 'utf8').match(
        /d="([^"]+)" opacity=/,
      )![1];
      expect(text.includes(secondary)).toBe(entry === '');
      expect(text.includes('react-native-svg')).toBe(native);
      expect(text.includes('http://www.w3.org/2000/svg')).toBe(!native);
      expect(text).toContain('react/jsx-runtime');
      expect(text).not.toContain('new Map(');
    },
    30000,
  );

  it('pulls in only the selected renderer and one fixed component', async () => {
    const { metafile } = await bundle('/bold/House', 'default');
    expect(Object.keys(metafile!.inputs).sort()).toEqual(['dist/esm/bold/House.js', ...sharedInputs].sort());
  });
});

it('statically bundles CommonJS barrels for browser targets without dynamic require failures', async () => {
  const result = await Bun.build({
    entrypoints: ['cjs-entry.cjs'],
    files: {
      'cjs-entry.cjs': [
        `const { HouseIcon } = require(${JSON.stringify(pkg.name)});`,
        `const { HeartIcon } = require(${JSON.stringify(`${pkg.name}/regular`)});`,
        'console.log(JSON.stringify({ house: HouseIcon.displayName, heart: HeartIcon.displayName }));',
      ].join('\n'),
    },
    target: 'browser',
    format: 'cjs',
    external: ['react', 'react/*'],
  });

  expect(result.success).toBe(true);
  expect(result.logs).toEqual([]);
  const bundled = await result.outputs[0].text();
  const root = mkdtempSync(join(tmpdir(), 'phosphor-cjs-bundle-'));

  try {
    const outFile = join(root, 'bundle.cjs');
    writeFileSync(outFile, bundled);
    const stdout = execFileSync('node', [outFile], {
      cwd: process.cwd(),
      encoding: 'utf8',
      env: { ...process.env, NODE_PATH: join(process.cwd(), 'node_modules') },
    });
    const parsed = JSON.parse(stdout) as Record<string, string>;

    expect(parsed).toEqual({ house: 'HouseIcon', heart: 'HeartRegularIcon' });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

it('typechecks Web declarations and declaration emit in isolation without native dependencies', () => {
  const root = mkdtempSync(join(tmpdir(), 'phosphor-web-'));
  const modules = join(root, 'node_modules');
  const target = join(modules, pkg.name);

  try {
    mkdirSync(target, { recursive: true });
    cpSync('package.json', join(target, 'package.json'));
    cpSync('dist/esm', join(target, 'dist/esm'), {
      recursive: true,
      filter: (file) => !file.endsWith('.js') && !file.endsWith('/defs'),
    });
    cpSync('dist/cjs', join(target, 'dist/cjs'), {
      recursive: true,
      filter: (file) => !file.endsWith('.js') && !file.endsWith('/defs'),
    });
    const reactTypes = require.resolve('@types/react/package.json');
    const cssTypes = createRequire(reactTypes).resolve('csstype/package.json');
    cpSync(dirname(reactTypes), join(modules, '@types/react'), {
      recursive: true,
    });
    cpSync(dirname(cssTypes), join(modules, 'csstype'), { recursive: true });
    cpSync('tests/consumer/web.tsx', join(root, 'web.tsx'));
    cpSync('tests/consumer/cjs.cts', join(root, 'cjs.cts'));
    expect(existsSync(join(modules, 'react-native-svg'))).toBe(false);
    expect(existsSync(join(modules, 'react-native'))).toBe(false);
    writeFileSync(
      join(root, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          strict: true,
          exactOptionalPropertyTypes: true,
          noEmit: true,
          skipLibCheck: false,
          target: 'ES2020',
          module: 'ESNext',
          moduleResolution: 'bundler',
          jsx: 'react-jsx',
        },
        files: ['web.tsx'],
      }),
    );
    writeFileSync(
      join(root, 'tsconfig.cjs.json'),
      JSON.stringify({
        compilerOptions: {
          strict: true,
          exactOptionalPropertyTypes: true,
          noEmit: true,
          skipLibCheck: false,
          target: 'ES2020',
          module: 'Node16',
          moduleResolution: 'Node16',
        },
        files: ['cjs.cts'],
      }),
    );
    execFileSync(process.execPath, ['--no-script', 'check', '-p', join(root, 'tsconfig.json')], { cwd: root });
    execFileSync(process.execPath, ['--no-script', 'check', '-p', join(root, 'tsconfig.cjs.json')], { cwd: root });

    // Each program stands alone: declaration emit must name re-exported icons, factory results, the factories
    // themselves and the parts that wrappers flatten the props into, all through the exports map.
    const emitPrograms = {
      'emit-icons.ts': [
        `import Home from '${pkg.name}/icons/House';`,
        `import { House as Bold } from '${pkg.name}/bold/House';`,
        'export const icons = { Home, Bold };',
      ],
      'emit-icons.cts': [`import home = require('${pkg.name}/icons/House');`, 'export const Home = home.default;'],
      'emit-factories.ts': [
        `import { createIcon, createSingleWeightIcon, IconBase } from '${pkg.name}/lib';`,
        'export const factories = { createIcon, createSingleWeightIcon };',
        'export const Base = IconBase;',
        "export const Dot = createSingleWeightIcon('M1,1', 'fill', 'Dot');",
      ],
      'emit-wrappers.ts': [
        "import { forwardRef, memo } from 'react';",
        `import Home from '${pkg.name}/icons/House';`,
        `import { IconBase } from '${pkg.name}/lib';`,
        `import type { IconBaseProps, IconProps } from '${pkg.name}/lib';`,
        'export const MemoHome = memo(Home);',
        'export const MemoBase = memo(IconBase);',
        'export const Labeled = forwardRef<SVGSVGElement, IconProps & { label: string }>(() => null);',
        'export const splitWeights = ({ weights, ...rest }: IconBaseProps) => ({ weights, rest });',
        'export const readTransform = (props: IconProps) => props.transform;',
      ],
    };

    for (const [file, lines] of Object.entries(emitPrograms)) {
      const commonjs = file.endsWith('.cts');
      const project = join(root, `tsconfig.${file}.json`);

      writeFileSync(join(root, file), `${lines.join('\n')}\n`);
      writeFileSync(
        project,
        JSON.stringify({
          compilerOptions: {
            strict: true,
            declaration: true,
            noEmit: true,
            skipLibCheck: false,
            target: 'ES2020',
            module: commonjs ? 'Node16' : 'ESNext',
            moduleResolution: commonjs ? 'Node16' : 'bundler',
          },
          files: [file],
        }),
      );
      execFileSync(process.execPath, ['--no-script', 'check', '-p', project], { cwd: root });
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 60000);

it.each(['esm', 'cjs'])(
  'avoids static React namespace access to unavailable react-server exports in %s/lib',
  (format) => {
    const root = `dist/${format}/lib`;
    const namespaces =
      /(?:import\s+\*\s+as\s+(\w+)\s+from\s+["']react["']|(\w+)\s*=\s*(?:__toESM\()?require\(["']react["']\))/g;
    const sources = listFiles(root, { filter: (path) => path.endsWith('.js') }).map((file) => ({
      file,
      source: readFileSync(join(root, file), 'utf8'),
    }));
    const names = new Set<string>();

    for (const { source } of sources) {
      for (const [, esm, cjs] of source.matchAll(namespaces)) {
        names.add(esm ?? cjs);
      }
    }

    expect(names.size).toBeGreaterThan(0);
    const access = new RegExp(`\\b(?:${[...names].join('|')})\\s*\\.\\s*(?:createContext|useContext|forwardRef)\\b`);

    for (const { file, source } of sources) {
      expect(source, file).not.toMatch(access);
    }
  },
);

it.each(['esm', 'cjs'])('ships only runtime JS and declarations in %s/lib', (format) => {
  const files = listFiles(`dist/${format}/lib`);
  const compiled = [
    'index',
    'context/config',
    'context/create',
    'context/icon-context',
    'context/resolve',
    'context/use-icon-context',
    'core/factory',
    'core/instance',
    'core/props',
    'core/weights',
    'native/IconBase',
    'native/use-native-icon',
    'utils/css',
    'utils/guards',
    'utils/object',
    'utils/string',
    'utils/svg',
    'web/IconBase',
    'web/use-web-icon',
  ];
  const runtime = ['IconBase', ...compiled];
  const types = [...compiled, 'types', 'context/types', 'core/types', 'native/types', 'web/types'];

  expect(files.sort()).toEqual([...runtime.map((file) => `${file}.js`), ...types.map((file) => `${file}.d.ts`)].sort());
});

it.each(['esm', 'cjs'])(
  'declares every name that %s/lib takes from #platform-types in both platform modules',
  (format) => {
    const lib = `dist/${format}/lib`;
    // A name missing on one platform would only surface there, and as a silent `any` under skipLibCheck.
    const platformNames = /\{([^}]+)\}\s*from\s*"#platform-types"/g;

    for (const entry of ['index.d.ts', 'types.d.ts', 'context/icon-context.d.ts', 'context/resolve.d.ts']) {
      const names = [...readFileSync(`${lib}/${entry}`, 'utf8').matchAll(platformNames)]
        .flatMap(([, list]) => list.split(','))
        .map((name) => name.trim())
        .filter(Boolean);

      expect(names.length, entry).toBeGreaterThan(0);

      for (const platform of ['web', 'native']) {
        const declarations = readFileSync(`${lib}/${platform}/types.d.ts`, 'utf8');

        for (const name of names) {
          expect(declarations, `${entry} takes ${name} from ${platform}/types.d.ts`).toMatch(
            new RegExp(`^export type ${name}\\b`, 'm'),
          );
        }
      }
    }
  },
);

it('keeps src/index.ts exports synchronized with scripts/core/exports.ts', () => {
  const indexDts = readFileSync('dist/esm/lib/index.d.ts', 'utf8');
  const valueMatches = [...indexDts.matchAll(/^export\s+\{([^}]+)\}/gm)].flatMap(([, list]) =>
    list
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
  );
  const typeMatches = [...indexDts.matchAll(/^export\s+type\s+\{([^}]+)\}/gm)].flatMap(([, list]) =>
    list
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
  );

  expect(valueMatches.sort()).toEqual([...rootRuntimeExports].sort());
  expect(typeMatches.sort()).toEqual(publicTypeExports);
});

it('deduplicates identical path literals across weights in defs modules', () => {
  const esmDefs = readFileSync('dist/esm/defs/House.js', 'utf8');
  const cjsDefs = readFileSync('dist/cjs/defs/House.js', 'utf8');

  expect(esmDefs).toContain(', regular];');
  expect(cjsDefs).toContain(', regular];');
});

it('publishes a theme-safe regular preview only for multi-weight ESM icons', () => {
  const house = icons.find((icon) => icon.name === 'house')!;
  const types = readFileSync('dist/esm/icons/House.d.ts', 'utf8');
  const expectedSvg = readFileSync(assetPath(house, IconStyle.REGULAR), 'utf8')
    .trim()
    .replace(
      /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 256 256"(?: fill="currentColor")?>/,
      '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 256 256" fill="#888">',
    );
  const encoded = Buffer.from(expectedSvg).toString('base64');

  expect(expectedSvg).toContain('width="24" height="24"');
  expect(expectedSvg).toContain('fill="#888"');
  expect(types).toContain(`@preview ![House](data:image/svg+xml;base64,${encoded})`);
  expect(types.split('base64,')).toHaveLength(2);
  expect(readFileSync('dist/cjs/icons/House.d.ts', 'utf8')).not.toContain('base64,');

  for (const weight of weights) {
    for (const format of ['esm', 'cjs']) {
      const single = readFileSync(`dist/${format}/${weight}/House.d.ts`, 'utf8');
      expect(single).not.toContain('base64,');
      expect(existsSync(`dist/${format}/defs/${weight}`)).toBe(false);
    }
  }
});

it('loads CommonJS barrels lazily without eager icon or definition requires', () => {
  const script = `
    const root = require('./dist/cjs/index.js');
    const cacheKeys = () => Object.keys(require.cache).map((key) => key.replace(/\\\\/g, '/'));
    const beforeIcons = cacheKeys().filter((key) => key.includes('/dist/cjs/icons/')).length;
    const beforeDefs = cacheKeys().filter((key) => key.includes('/dist/cjs/defs/')).length;
    const exportCount = Object.keys(root).length;
    const House = root.HouseIcon;
    const afterIcons = cacheKeys().filter((key) => key.includes('/dist/cjs/icons/')).length;
    const afterDefs = cacheKeys().filter((key) => key.includes('/dist/cjs/defs/')).length;
    console.log(JSON.stringify({
      beforeIcons,
      beforeDefs,
      exportCount,
      afterIcons,
      afterDefs,
      displayName: House.displayName,
    }));
  `;
  const output = execFileSync('node', ['-e', script], { encoding: 'utf8' });
  const metrics = JSON.parse(output) as LazyBarrelMetrics;

  expect(metrics.beforeIcons).toBe(0);
  expect(metrics.beforeDefs).toBe(0);
  expect(metrics.exportCount).toBeGreaterThan(3000);
  expect(metrics.afterIcons).toBe(1);
  expect(metrics.afterDefs).toBe(1);
  expect(metrics.displayName).toBe('HouseIcon');
});

it('resolves CommonJS exports cleanly with zero untranspiled ESM syntax in dist/cjs', () => {
  for (const suffix of ['', '/ssr', '/lib', '/icons/House', '/regular', '/regular/House', '/duotone/Sparkle']) {
    expect(toPosixPath(require.resolve(`${pkg.name}${suffix}`))).toContain('/dist/cjs/');
  }

  const cjsFiles = listFiles('dist/cjs', { filter: (file) => file.endsWith('.js') });
  const esmStatement = /^\s*(?:import|export)\s/m;

  for (const file of cjsFiles) {
    const contents = readFileSync(join('dist/cjs', file), 'utf8');
    expect(contents, file).not.toMatch(esmStatement);
  }
});

it('keeps the module formats and declaration paths aligned for all exports', () => {
  expect(pkg).not.toHaveProperty('typesVersions');
  expect(pkg).not.toHaveProperty('imports');
  expect(pkg.type).toBe('module');
  expect(pkg.compilerOptions).toEqual({ strict: true, jsx: 'react-jsx' });
  expect(pkg.peerDependencies['react-native']).toBe('>=0.79.0');
  // Older releases do not compile on Android with React Native 0.79.
  expect(pkg.peerDependencies['react-native-svg']).toBe('>=15.8.0');
  expect(pkg.packageManager).toMatch(/^bun@\d+\.\d+\.\d+$/);

  for (const format of ['esm', 'cjs']) {
    for (const rel of ['index.d.ts', 'context/icon-context.d.ts', 'context/resolve.d.ts']) {
      expect(readFileSync(`dist/${format}/lib/${rel}`, 'utf8')).not.toContain('/web/');
    }
  }
  expect(Object.keys(pkg.exports).sort()).toEqual(
    [
      '.',
      './lib',
      './ssr',
      './icons/*',
      './package.json',
      ...weights.flatMap((weight) => [`./${weight}`, `./${weight}/*`]),
    ].sort(),
  );

  for (const [path, entry] of Object.entries(pkg.exports)) {
    if (path === './package.json') {
      continue;
    }

    const stem = path === '.' ? 'index' : path.slice(2) + (path.endsWith('*') ? '' : '/index');
    const esm = `./dist/esm/${stem}`;
    const cjs = `./dist/cjs/${stem}`;

    expect(Object.keys(entry as object)).toEqual(['import', 'require', 'default']);
    expect(entry).toEqual({
      import: { types: `${esm}.d.ts`, default: `${esm}.js` },
      require: { types: `${cjs}.d.ts`, default: `${cjs}.js` },
      default: { types: `${cjs}.d.ts`, default: `${cjs}.js` },
    });
  }
});
