import { expect, it } from 'bun:test';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { IconStyle } from '@phosphor-icons/core';
import type { IconEntry } from '@phosphor-icons/core';

import { assetPath } from '../scripts/catalog';
import { weights } from '../scripts/core/weights';
import { icons } from '../scripts/icons';
import { parseCliArgs, renamePackage } from '../scripts/package';
import { parseSvg } from '../scripts/svg';
import { listFiles, toPosixPath } from '../scripts/utils/fs';
import { isValidGitHubRepoSlug, parseGitHubRepoSlug } from '../scripts/utils/github';
import { escapeRegExp, kebabToPascal } from '../scripts/utils/string';
import { validate } from '../scripts/validate';
import type { PackageManifest, PackageName } from './types';

const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><path d="M1,2"/></svg>';

it.each([
  svg.replace('<svg ', '<svg id="x" '),
  svg.replace('<path ', '<path stroke="red" '),
  svg.replace('</svg>', '<title>Bad</title></svg>'),
  svg.replace('<path', '<g/><path'),
  svg.replace('M1,2', 'M1,2" bogus="'),
  svg.replace('/>', ' opacity="1.1"/>'),
  svg.replace('/>', ' opacity="0.5" fill="red"/>'),
  svg.replace('256 256', '16 16'),
  svg.replace('<path d="M1,2"/>', ''),
  svg.replace('M1,2', 'M1,2L'),
  svg.replace('M1,2', 'MZ'),
  svg.replace('M1,2', 'M1'),
  svg.replace('M1,2', 'M1,2C3,4'),
  svg.replace('M1,2', 'L1,2'),
  svg.replace('M1,2', 'M1,2A1,2,3'),
  svg.replace('M1,2', 'M0,0L10,,20'),
  svg.replace('M1,2', 'M0,0L10\u00A020'),
  svg.replace('M1,2', 'M,0,0'),
  svg.replace('M1,2', 'M0,0,'),
  `${svg}<path/>`,
])('rejects unsupported XML %#', (input) => {
  expect(() => parseSvg(input, 'bad.svg')).toThrow('bad.svg');
});

it('preserves ordered path data, including transparent layers', () => {
  expect(parseSvg(svg, 'ok.svg')).toBe('M1,2');
  expect(parseSvg(svg.replace('/>', ' opacity="0"/><path d="M0,0"/>'), 'ok.svg')).toEqual([['M1,2', 0], 'M0,0']);
});

it('validates package names, CLI flags and --repo slugs before changing import examples', () => {
  expect(parseCliArgs(['@new/icons'])).toEqual({ name: '@new/icons', repo: undefined });
  expect(parseCliArgs(['@new/icons', '--repo', 'new-org/new-icons'])).toEqual({
    name: '@new/icons',
    repo: 'new-org/new-icons',
  });
  expect(parseCliArgs(['--repo=new-org/new-icons', '@new/icons'])).toEqual({
    name: '@new/icons',
    repo: 'new-org/new-icons',
  });

  for (const badArgs of [
    [],
    ['a', 'b'],
    ['@new/icons', '--repo'],
    ['@new/icons', '--repo', '--flag'],
    ['@new/icons', '--repo='],
    ['@new/icons', '--unknown'],
    ['@new/icons', '--repo', 'a/b', '--repo', 'c/d'],
  ]) {
    expect(() => parseCliArgs(badArgs)).toThrow(/Usage:/);
  }

  const root = mkdtempSync(join(tmpdir(), 'phosphor-'));

  try {
    mkdirSync(join(root, 'tests/consumer'), { recursive: true });
    const files = [
      'README.md',
      'tests/consumer/web.tsx',
      'tests/consumer/native.tsx',
      'tests/consumer/esm.mts',
      'tests/consumer/cjs.cts',
    ];
    const examples = (name: string, path: string) => {
      if (path === 'README.md') {
        return [
          `# ${name}`,
          '',
          `Install \`${name}\` with prose words old.pkg and type preserved.`,
          `bun add ${name} react-native-svg`,
          `npx expo install ${name}`,
          `import Icon from "${name}/icons/House";`,
          'old.pkg-plus my-old.pkg oldXpkg https://example.org/old.pkg',
          '',
        ].join('\n');
      }

      return [
        `import type { IconProps } from "${name}";`,
        `import Icon from "${name}/icons/House";`,
        '',
        `import("${name}/regular/House");`,
        `require("${name}/lib");`,
        ...(path.endsWith('.tsx') ? [`<Text>${name}</Text>;`] : []),
        '// prose old.pkg and keyword type stay untouched',
        '',
      ].join('\n');
    };
    const file = join(root, 'package.json');

    for (const name of [undefined, null, 42, '']) {
      writeFileSync(file, JSON.stringify({ name }));
      expect(() => renamePackage('new', root)).toThrow(/package.json.*string name/);
    }

    writeFileSync(file, JSON.stringify({ name: 'old.pkg', version: '1.0.0' }));

    for (const path of files) {
      writeFileSync(join(root, path), examples('old.pkg', path));
    }

    for (const bad of [
      '',
      'Bad',
      'bad name',
      '.hidden',
      'node_modules',
      'fs',
      'a/b',
      '@org/../b',
      '@org/_name',
      'a'.repeat(215),
    ]) {
      expect(() => renamePackage(bad, root)).toThrow();
    }

    for (const badRepo of [
      '',
      'noslash',
      'a/b/c',
      '/repo',
      'owner/',
      '../repo',
      'owner/..',
      'owner/.',
      'owner/repo.git',
      '-bad/repo',
      'owner/bad space',
    ]) {
      expect(() => renamePackage('@new/icons', root, { repo: badRepo })).toThrow(/--repo/);
    }

    expect(() => renamePackage('@new/icons', root, { repo: 'new-org/new-icons' })).toThrow(/repository\.url/);

    renamePackage('@new/icons', root);
    expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual({
      name: '@new/icons',
      version: '1.0.0',
    });

    for (const path of files) {
      expect(readFileSync(join(root, path), 'utf8')).toBe(examples('@new/icons', path));
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

it('renames the context symbol, hero SVG banners, --repo URLs and optional Expo references through the script entrypoint', () => {
  const root = mkdtempSync(join(tmpdir(), 'phosphor-cli-'));

  try {
    mkdirSync(join(root, '.github'), { recursive: true });
    mkdirSync(join(root, 'tests/consumer'), { recursive: true });
    mkdirSync(join(root, 'example/tests'), { recursive: true });
    mkdirSync(join(root, 'example/src/shared/ui'), { recursive: true });
    mkdirSync(join(root, 'example/node_modules/dependency'), { recursive: true });
    mkdirSync(join(root, 'example/dist-export'), { recursive: true });
    mkdirSync(join(root, 'src/context'), { recursive: true });
    const contextFile = join(root, 'src/context/config.ts');
    writeFileSync(contextFile, 'const key = Symbol.for("@old/icons/v1/IconContext");');
    writeFileSync(
      join(root, 'package.json'),
      JSON.stringify({
        name: '@old/icons',
        homepage: 'https://github.com/Old-Org/Old-Icons#readme',
        repository: { type: 'git', url: 'git+https://github.com/Old-Org/Old-Icons.git' },
        bugs: { url: 'https://github.com/Old-Org/Old-Icons/issues' },
      }),
    );
    writeFileSync(
      join(root, '.github/hero-dark.svg'),
      '<svg xmlns="http://www.w3.org/2000/svg"><text x="72" y="47">@old/icons</text><text x="26" y="160">1,512 icons across 6 weights</text></svg>\n',
    );
    writeFileSync(
      join(root, '.github/hero-light.svg'),
      '<svg xmlns="http://www.w3.org/2000/svg"><text x="72" y="47">@old/icons</text></svg>\n',
    );
    const oldImport = 'import Home from "@old/icons/icons/House";';
    // The example may be split into any number of source files, so the script has to find them itself.
    const files = [
      'tests/consumer/web.tsx',
      'tests/consumer/native.tsx',
      'tests/consumer/esm.mts',
      'tests/consumer/cjs.cts',
      'example/tests/smoke.test.tsx',
      'example/src/shared/ui/Sample.tsx',
    ];
    const untouched = ['example/node_modules/dependency/index.ts', 'example/dist-export/bundle.js'];

    for (const file of [...files, ...untouched]) {
      writeFileSync(join(root, file), oldImport);
    }

    writeFileSync(
      join(root, 'README.md'),
      [
        '# @old/icons',
        '',
        '[![npm](https://img.shields.io/npm/v/%40old%2Ficons?label=npm)](https://www.npmjs.com/package/@old/icons)',
        '[![CI](https://img.shields.io/github/actions/workflow/status/old-org/old-icons/ci.yml?branch=main)](https://github.com/old-org/old-icons/actions/workflows/ci.yml)',
        '[![Provenance](https://img.shields.io/badge/SLSA-provenance-166534)](https://www.npmjs.com/package/@old/icons#provenance)',
        '[![License](https://img.shields.io/npm/l/%40old%2Ficons?color=586962)](./LICENSE)',
        '',
        '<img src="https://raw.githubusercontent.com/old-org/old-icons/main/.github/hero-light.svg">',
        '',
        'import Home from "@old/icons/icons/House";',
        '',
      ].join('\n'),
    );
    writeFileSync(join(root, 'bun.lock'), '{"workspaces": {"": {"name": "@old/icons",},},}');
    writeFileSync(join(root, 'example/src/App.tsx'), '<Text>@old/icons</Text>');
    writeFileSync(join(root, 'example/package.json'), '{"dependencies":{"expo":"~58.1.4"}}');
    expect(() => renamePackage('expo', root)).toThrow(/collides/);

    execFileSync(
      process.execPath,
      [join(process.cwd(), 'scripts/package.ts'), '@new/icons', '--repo', 'new-org/new-icons'],
      { cwd: root },
    );

    for (const file of files) {
      expect(readFileSync(join(root, file), 'utf8').trimEnd()).toBe('import Home from "@new/icons/icons/House";');
    }

    for (const file of untouched) {
      expect(readFileSync(join(root, file), 'utf8')).toBe(oldImport);
    }

    const updatedPkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as PackageManifest;
    expect(updatedPkg.name).toBe('@new/icons');
    expect(updatedPkg.homepage).toBe('https://github.com/new-org/new-icons#readme');
    expect(updatedPkg.repository).toEqual({ type: 'git', url: 'git+https://github.com/new-org/new-icons.git' });
    expect(updatedPkg.bugs).toEqual({ url: 'https://github.com/new-org/new-icons/issues' });

    const updatedReadme = readFileSync(join(root, 'README.md'), 'utf8');
    expect(updatedReadme).not.toContain('@old/icons');
    expect(updatedReadme).not.toContain('%40old%2Ficons');
    expect(updatedReadme).not.toContain('old-org/old-icons');
    expect(updatedReadme).toContain('https://img.shields.io/npm/v/%40new%2Ficons?label=npm');
    expect(updatedReadme).toContain('https://img.shields.io/npm/l/%40new%2Ficons?color=586962');
    expect(updatedReadme).toContain('(https://www.npmjs.com/package/@new/icons)');
    expect(updatedReadme).toContain('(https://www.npmjs.com/package/@new/icons#provenance)');
    expect(updatedReadme).toContain('https://raw.githubusercontent.com/new-org/new-icons/main/.github/hero-light.svg');

    expect(readFileSync(join(root, '.github/hero-dark.svg'), 'utf8')).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg"><text x="72" y="47">@new/icons</text><text x="26" y="160">1,512 icons across 6 weights</text></svg>\n',
    );
    expect(readFileSync(join(root, '.github/hero-light.svg'), 'utf8')).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg"><text x="72" y="47">@new/icons</text></svg>\n',
    );
    expect(readFileSync(contextFile, 'utf8')).toBe('const key = Symbol.for("@new/icons/v1/IconContext");\n');
    expect(Bun.JSONC.parse(readFileSync(join(root, 'bun.lock'), 'utf8'))).toEqual({
      workspaces: { '': { name: '@new/icons' } },
    });
    expect(readFileSync(join(root, 'example/src/App.tsx'), 'utf8')).toBe('<Text>@new/icons</Text>;\n');
    expect(JSON.parse(readFileSync(join(root, 'example/package.json'), 'utf8'))).toEqual({
      dependencies: { expo: '~58.1.4' },
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

it('keeps the real README tables, hero SVG banners, example template specifiers and imports formatted after a rename', () => {
  const root = mkdtempSync(join(tmpdir(), 'phosphor-format-'));

  try {
    mkdirSync(join(root, '.github'), { recursive: true });

    for (const path of [
      'bunfig.toml',
      'package.json',
      'README.md',
      '.github/hero-dark.svg',
      '.github/hero-light.svg',
      'tests/consumer',
      'src/context',
    ]) {
      cpSync(path, join(root, path), { recursive: true });
    }

    // Copy the whole example except what is installed or generated, so files added to it later are covered too.
    cpSync('example', join(root, 'example'), {
      recursive: true,
      filter: (path) => !/[\\/](?:node_modules|\.expo|dist(?:-[^\\/]*)?)$/.test(path),
    });

    const exampleSources = listFiles(join(root, 'example'), {
      filter: (path) => /\.tsx?$/.test(path),
    }).map((path) => `example/${path}`);

    expect(exampleSources).toContain('example/src/App.tsx');
    expect(() => renamePackage('react', root)).toThrow(/collides/);

    const heroFiles = ['.github/hero-dark.svg', '.github/hero-light.svg'];
    const originalSnapshots = new Map(
      ['package.json', 'README.md', 'example/README.md', ...heroFiles, 'tests/consumer/web.tsx', ...exampleSources].map(
        (path) => [path, readFileSync(join(root, path), 'utf8')],
      ),
    );

    // A renamed fork runs this suite under its own package name, so the name and repo are read instead of assumed.
    const { name: originalName, repository } = JSON.parse(
      readFileSync(join(root, 'package.json'), 'utf8'),
    ) as PackageName;
    const originalEncodedName = encodeURIComponent(originalName);
    const originalRepo = parseGitHubRepoSlug(repository)!;

    const name = 'zzzz-renamed-phosphor-icons';
    execFileSync(process.execPath, [join(process.cwd(), 'scripts/package.ts'), name], { cwd: root });

    const readme = readFileSync(join(root, 'README.md'), 'utf8');
    const githubRepoUrlPattern = new RegExp(
      `https:\\/\\/(?:github\\.com|raw\\.githubusercontent\\.com|img\\.shields\\.io\\/github\\/actions\\/workflow\\/status)\\/${escapeRegExp(originalRepo)}(?=[/#)?]|$)`,
      'gi',
    );
    const readmeWithoutRepoUrls = readme.replace(githubRepoUrlPattern, '');
    expect(readme).toContain(`${name}/regular/House`);
    expect(readme).toContain(`https://img.shields.io/npm/v/${encodeURIComponent(name)}?`);
    expect(readme).toContain(`https://img.shields.io/npm/l/${encodeURIComponent(name)}?`);
    expect(readme).toContain(`(https://www.npmjs.com/package/${name})`);
    expect(readme).toContain(`(https://www.npmjs.com/package/${name}#provenance)`);
    expect(readmeWithoutRepoUrls).not.toContain(originalName);
    expect(readmeWithoutRepoUrls).not.toContain(originalEncodedName);
    expect(readme).toMatch(githubRepoUrlPattern);

    for (const heroFile of heroFiles) {
      const hero = readFileSync(join(root, heroFile), 'utf8');
      expect(hero, heroFile).toContain(`>${name}</text>`);
      expect(hero, heroFile).not.toContain(originalName);
      expect(hero, heroFile).not.toContain(originalEncodedName);
    }

    expect(readFileSync(join(root, 'example/README.md'), 'utf8')).toContain(`${name}/package.json`);
    expect(readFileSync(join(root, 'example/README.md'), 'utf8')).not.toContain(originalName);
    const smokeTest = readFileSync(join(root, 'example/tests/smoke.test.tsx'), 'utf8');
    expect(smokeTest).toContain(`require.resolve(\`${name}\${suffix}\`)`);

    // Match whole module specifiers: a bare substring would also hit names contained in the temporary one.
    for (const path of exampleSources) {
      const source = readFileSync(join(root, path), 'utf8');

      for (const reference of [`'${originalName}'`, `'${originalName}/`, `\`${originalName}\${`]) {
        expect(source, path).not.toContain(reference);
      }
    }

    // Exercise scoped rename combined with --repo migration on the real README and manifest.
    const nextScoped = '@zzzz-renamed/phosphor-icons';
    const nextRepo = 'zzzz-renamed/phosphor-icons';
    execFileSync(process.execPath, [join(process.cwd(), 'scripts/package.ts'), nextScoped, '--repo', nextRepo], {
      cwd: root,
    });
    const repoReadme = readFileSync(join(root, 'README.md'), 'utf8');
    expect(repoReadme).not.toMatch(githubRepoUrlPattern);
    expect(repoReadme).not.toContain(originalName);
    expect(repoReadme).not.toContain(originalEncodedName);
    expect(repoReadme).toContain(`https://img.shields.io/npm/v/${encodeURIComponent(nextScoped)}?`);
    expect(repoReadme).toContain(`https://img.shields.io/github/actions/workflow/status/${nextRepo}/ci.yml?`);
    expect(repoReadme).toContain(`https://raw.githubusercontent.com/${nextRepo}/main/.github/hero-dark.svg`);
    expect(repoReadme).toContain(`https://raw.githubusercontent.com/${nextRepo}/main/.github/hero-light.svg`);
    expect(repoReadme).toContain('https://github.com/phosphor-icons/core');

    // Round-trip through TypeScript keyword and common identifier package names without corrupting syntax, SVG or prose.
    renamePackage('type', root);
    renamePackage('icons', root);
    renamePackage(originalName, root, { repo: originalRepo });

    for (const [path, snapshot] of originalSnapshots) {
      expect(readFileSync(join(root, path), 'utf8'), path).toBe(snapshot);
    }

    execFileSync(process.execPath, ['--no-script', 'fmt', '--check'], {
      cwd: root,
    });
    execFileSync(process.execPath, ['--no-script', 'fmt', '--check'], {
      cwd: join(root, 'example'),
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

it('requires one mapped SVG for each weight and rejects leftover assets, morphology mismatches and *Icon export collisions', () => {
  const icon = icons[0];
  const files = weights.map((weight) => assetPath(icon, weight));
  expect(validate([icon], files)[0]).toHaveLength(6);

  for (const file of files) {
    expect(() =>
      validate(
        [icon],
        files.filter((path) => path !== file),
      ),
    ).toThrow(file);
  }

  expect(() => validate([icon], [...files, 'extra.svg'])).toThrow('Unmapped SVG: extra.svg');
  expect(escapeRegExp('@syntum/phosphor+v1.0?')).toBe('@syntum/phosphor\\+v1\\.0\\?');
  expect(toPosixPath('a\\b\\c.svg')).toBe('a/b/c.svg');
  expect(listFiles(join(tmpdir(), 'phosphor-nonexistent-dir'))).toEqual([]);
  expect(isValidGitHubRepoSlug('syntum/phosphor')).toBe(true);
  expect(isValidGitHubRepoSlug('owner/repo.git')).toBe(false);
  expect(parseGitHubRepoSlug({ url: 'git+https://github.com/syntum/phosphor.git' })).toBe('syntum/phosphor');
  expect(parseGitHubRepoSlug('https://github.com/syntum/phosphor/')).toBe('syntum/phosphor');
  expect(parseGitHubRepoSlug({ url: 'https://gitlab.com/syntum/phosphor.git' })).toBeNull();
  expect(kebabToPascal('receipt-arrow-left')).toBe('ReceiptArrowLeft');
  expect(kebabToPascal('Bad-Name')).toBe('');

  expect(() =>
    validate(
      [
        {
          ...icon,
          pascal_name: `${icon.pascal_name}Mismatch`,
        },
      ],
      files,
    ),
  ).toThrow(/Invalid or duplicate icon name/);

  expect(() =>
    validate(
      [
        {
          ...icon,
          alias: {
            name: `${icon.name}-icon`,
            pascal_name: `${icon.pascal_name}Icon`,
          },
        },
      ],
      files,
    ),
  ).toThrow(/Invalid or duplicate icon name/);

  for (const [kebab, reserved] of [
    ['icon-context', 'IconContext'],
    ['icon-base', 'IconBase'],
    ['icon', 'Icon'],
    ['icon-props', 'IconProps'],
    ['icon-component', 'IconComponent'],
    ['cross-platform-props', 'CrossPlatformProps'],
    ['index', 'Index'],
  ] as const) {
    expect(kebabToPascal(kebab)).toBe(reserved);
    expect(() =>
      validate(
        [
          {
            ...icon,
            alias: {
              name: kebab,
              pascal_name: reserved,
            },
          },
        ],
        files,
      ),
    ).toThrow(/Invalid or duplicate icon name/);
  }
});

it('enforces weight layer contracts across duotone and opaque weights', () => {
  const sample: IconEntry = icons.find((entry) => entry.name === 'house')!;
  const files = weights.map((weight) => assetPath(sample, weight));
  const validHollowBox =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor"><path d="M224,32V224H32V32ZM48,48V208H208V48Z"/></svg>';
  const validDuotoneBox =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor"><path d="M216,40V216H40V40Z" opacity="0.2"/><path d="M224,32V224H32V32ZM48,48V208H208V48Z"/></svg>';
  const makeReader =
    (overrides: Partial<Record<IconStyle, string>> = {}) =>
    (_entry: IconEntry, weight: IconStyle) =>
      overrides[weight] ?? (weight === IconStyle.DUOTONE ? validDuotoneBox : validHollowBox);

  expect(validate([sample], files, makeReader())).toHaveLength(1);

  for (const nonDuotone of [IconStyle.THIN, IconStyle.LIGHT, IconStyle.REGULAR, IconStyle.BOLD, IconStyle.FILL]) {
    expect(() => validate([sample], files, makeReader({ [nonDuotone]: validDuotoneBox }))).toThrow(
      /opacity is forbidden/,
    );
  }

  for (const badDuotone of [
    validHollowBox,
    validDuotoneBox.replace('0.2', '0.4'),
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor"><path d="M216,40V216H40V40Z" opacity="0.2"/><path d="M224,32V224H32V32Z" opacity="0.2"/></svg>',
  ]) {
    expect(() => validate([sample], files, makeReader({ [IconStyle.DUOTONE]: badDuotone }))).toThrow(
      /duotone weight must contain \[d, 0\.2\]/,
    );
  }
});
