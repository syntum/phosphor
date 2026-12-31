import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { builtinModules } from 'node:module';
import { join } from 'node:path';

import type { CliRenameArgs, ExampleFileUpdate, FileUpdate, RenamePackageOptions } from './types';
import { listFiles } from './utils/fs';
import { isValidGitHubRepoSlug, parseGitHubRepoSlug } from './utils/github';
import { escapeRegExp } from './utils/string';

const MAX_PACKAGE_NAME_LENGTH = 214;
const USAGE_MESSAGE = 'Usage: bun run rename-package <new-package-name> [--repo <owner/repo>]';

// Installed or generated directories of the example. Any other directory may hold sources that name the package.
const generatedDirectory = /^(?:\..*|node_modules|dist(?:-.*)?|web-build)$/;

function collectDependencies(manifestPath: string, currentName: string, target: Set<string>) {
  if (!existsSync(manifestPath)) {
    return;
  }

  const parsed = JSON.parse(readFileSync(manifestPath, 'utf8')) as Record<string, unknown> | null;

  for (const field of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
    const group = parsed?.[field];

    if (group && typeof group === 'object') {
      for (const dep of Object.keys(group)) {
        if (dep !== currentName) {
          target.add(dep);
        }
      }
    }
  }
}

export function renamePackage(name: string, root = process.cwd(), options: RenamePackageOptions = {}) {
  if (
    !name ||
    name.length > MAX_PACKAGE_NAME_LENGTH ||
    !/^(?:@[a-z0-9~-][a-z0-9._~-]*\/)?[a-z0-9-][a-z0-9._-]*$/.test(name) ||
    ['node_modules', 'favicon.ico', ...builtinModules].includes(name)
  ) {
    throw new Error('Expected a valid lowercase npm package name, optionally scoped.');
  }

  const { repo } = options;

  if (repo !== undefined && !isValidGitHubRepoSlug(repo)) {
    throw new Error('Expected --repo in <owner>/<repo> format.');
  }

  const file = join(root, 'package.json');
  const pkg = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown> | null;

  if (typeof pkg?.name !== 'string' || !pkg.name.trim()) {
    throw new Error('Expected package.json to contain a non-empty string name.');
  }

  const currentName = pkg.name;
  const currentRepo = repo === undefined ? undefined : parseGitHubRepoSlug(pkg.repository);

  if (repo !== undefined && currentRepo === null) {
    throw new Error('Expected package.json repository.url to point to a GitHub <owner>/<repo>.');
  }

  const reserved = new Set<string>();
  collectDependencies(file, currentName, reserved);
  collectDependencies(join(root, 'example/package.json'), currentName, reserved);
  collectDependencies(join(root, 'tests/react-18/package.json'), currentName, reserved);

  if (reserved.has(name)) {
    throw new Error(`Package name "${name}" collides with an existing dependency.`);
  }

  const escaped = escapeRegExp(currentName);
  const escapedEncoded = escapeRegExp(encodeURIComponent(currentName));
  const encodedName = encodeURIComponent(name);
  const codeReference = new RegExp(`([>\`'"])${escaped}(?=\\$\\{|[</\`'"])`, 'g');
  const headingReference = new RegExp(`^(#\\s+)${escaped}(?=$)`, 'gm');
  const installReference = new RegExp(
    `((?:bun|pnpm|yarn)\\s+add\\s+|npm\\s+(?:install|i)\\s+|npx\\s+expo\\s+install\\s+)${escaped}(?=$|\\s)`,
    'gm',
  );
  const shieldsReference = new RegExp(
    `(https:\\/\\/img\\.shields\\.io\\/npm\\/(?:v|l)\\/)${escapedEncoded}(?=[?#)])`,
    'g',
  );
  const npmPackageReference = new RegExp(`(https:\\/\\/www\\.npmjs\\.com\\/package\\/)${escaped}(?=[)#?]|$)`, 'g');
  const svgTextReference = new RegExp(`(<text\\b[^>]*>)${escaped}(?=<\\/text>)`, 'g');
  const githubRepoReference =
    currentRepo == null
      ? undefined
      : new RegExp(
          `(https:\\/\\/(?:github\\.com|raw\\.githubusercontent\\.com|img\\.shields\\.io\\/github\\/actions\\/workflow\\/status)\\/)${escapeRegExp(currentRepo)}(?=[/#)?]|$)`,
          'gi',
        );

  const optional = [
    'bun.lock',
    'src/context/config.ts',
    'example/README.md',
    '.github/hero-dark.svg',
    '.github/hero-light.svg',
  ].filter((path) => existsSync(join(root, path)));
  const sources = [
    'README.md',
    'tests/consumer/web.tsx',
    'tests/consumer/native.tsx',
    'tests/consumer/esm.mts',
    'tests/consumer/cjs.cts',
  ];
  const updates: FileUpdate[] = [...sources, ...optional].map((path) => {
    const target = join(root, path);
    const original = readFileSync(target, 'utf8');

    if (path === 'bun.lock') {
      return {
        target,
        text: original.replace(`"name": "${currentName}"`, `"name": "${name}"`),
      };
    }

    if (path.endsWith('.svg')) {
      return {
        target,
        text: original.replace(svgTextReference, `$1${name}`),
      };
    }

    if (path.endsWith('.md')) {
      let text = original
        .replace(headingReference, `$1${name}`)
        .replace(installReference, `$1${name}`)
        .replace(shieldsReference, `$1${encodedName}`)
        .replace(npmPackageReference, `$1${name}`)
        .replace(codeReference, `$1${name}`);

      if (githubRepoReference && repo !== undefined) {
        text = text.replace(githubRepoReference, `$1${repo}`);
      }

      return { target, text };
    }

    return {
      target,
      text: original.replace(codeReference, `$1${name}`),
    };
  });

  // The example is free to grow new files, so its sources are discovered and only the ones that change are touched.
  const exampleRoot = join(root, 'example');
  const exampleSources = listFiles(exampleRoot, {
    filter: (path) => /\.[cm]?[jt]sx?$/.test(path),
    ignoreDirectory: (entryName) => generatedDirectory.test(entryName),
  });
  const exampleUpdates: ExampleFileUpdate[] = exampleSources
    .map((path) => {
      const target = join(exampleRoot, path);
      const original = readFileSync(target, 'utf8');

      return { path, target, original, text: original.replace(codeReference, `$1${name}`) };
    })
    .filter(({ original, text }) => text !== original);

  for (const { target, text } of [...updates, ...exampleUpdates]) {
    writeFileSync(target, text);
  }

  const updatedPkg =
    repo === undefined
      ? { ...pkg, name }
      : {
          ...pkg,
          name,
          homepage: `https://github.com/${repo}#readme`,
          repository:
            pkg.repository && typeof pkg.repository === 'object' && !Array.isArray(pkg.repository)
              ? { ...(pkg.repository as Record<string, unknown>), url: `git+https://github.com/${repo}.git` }
              : { type: 'git', url: `git+https://github.com/${repo}.git` },
          bugs:
            pkg.bugs && typeof pkg.bugs === 'object' && !Array.isArray(pkg.bugs)
              ? { ...(pkg.bugs as Record<string, unknown>), url: `https://github.com/${repo}/issues` }
              : { url: `https://github.com/${repo}/issues` },
        };

  writeFileSync(file, `${JSON.stringify(updatedPkg, null, 2)}\n`);

  const targets = ['package.json', ...sources, ...optional.filter((path) => path.startsWith('src/'))].filter(
    (path) => !path.endsWith('.svg'),
  );
  execFileSync(process.execPath, ['--no-script', 'fmt', ...targets], {
    cwd: root,
  });

  const exampleFormatted = [
    ...optional.filter((path) => path.startsWith('example/')).map((path) => path.slice('example/'.length)),
    ...exampleUpdates.map(({ path }) => path),
  ].filter((path) => !path.endsWith('.svg'));

  if (exampleFormatted.length) {
    execFileSync(process.execPath, ['--no-script', 'fmt', ...exampleFormatted], {
      cwd: exampleRoot,
    });
  }
}

export function parseCliArgs(argv: readonly string[]): CliRenameArgs {
  let name: string | undefined;
  let repo: string | undefined;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === '--repo') {
      const value = argv[index + 1];

      if (repo !== undefined || value === undefined || value.startsWith('-')) {
        throw new Error(USAGE_MESSAGE);
      }

      repo = value;
      index += 1;
      continue;
    }

    if (arg.startsWith('--repo=')) {
      const value = arg.slice('--repo='.length);

      if (repo !== undefined || !value) {
        throw new Error(USAGE_MESSAGE);
      }

      repo = value;
      continue;
    }

    if (arg.startsWith('-') || name !== undefined) {
      throw new Error(USAGE_MESSAGE);
    }

    name = arg;
  }

  if (name === undefined) {
    throw new Error(USAGE_MESSAGE);
  }

  return { name, repo };
}

if (import.meta.main) {
  const { name, repo } = parseCliArgs(process.argv.slice(2));
  renamePackage(name, process.cwd(), { repo });
}
