import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { builtinModules } from 'node:module';
import { join } from 'node:path';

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

// Installed or generated directories of the example. Any other directory may hold sources that name the package.
const generatedDirectory = /^(?:\..*|node_modules|dist(?:-.*)?|web-build)$/;

function collectSources(root: string, directory = ''): string[] {
  return readdirSync(join(root, directory), { withFileTypes: true }).flatMap((entry) => {
    const path = directory ? `${directory}/${entry.name}` : entry.name;

    if (entry.isDirectory()) {
      return generatedDirectory.test(entry.name) ? [] : collectSources(root, path);
    }

    return /\.[cm]?[jt]sx?$/.test(entry.name) ? [path] : [];
  });
}

export function renamePackage(name: string, root = process.cwd()) {
  if (
    !name ||
    name.length > 214 ||
    !/^(?:@[a-z0-9~-][a-z0-9._~-]*\/)?[a-z0-9-][a-z0-9._-]*$/.test(name) ||
    ['node_modules', 'favicon.ico', ...builtinModules].includes(name)
  ) {
    throw new Error('Expected a valid lowercase npm package name, optionally scoped.');
  }

  const file = join(root, 'package.json');
  const pkg = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown> | null;

  if (typeof pkg?.name !== 'string' || !pkg.name.trim()) {
    throw new Error('Expected package.json to contain a non-empty string name.');
  }

  const currentName = pkg.name;
  const reserved = new Set<string>();
  collectDependencies(file, currentName, reserved);
  collectDependencies(join(root, 'example/package.json'), currentName, reserved);
  collectDependencies(join(root, 'tests/react-18/package.json'), currentName, reserved);

  if (reserved.has(name)) {
    throw new Error(`Package name "${name}" collides with an existing dependency.`);
  }

  const escaped = currentName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const codeReference = new RegExp(`([>\`'"])${escaped}(?=\\$\\{|[</\`'"])`, 'g');
  const headingReference = new RegExp(`^(#\\s+)${escaped}(?=$)`, 'gm');
  const installReference = new RegExp(
    `((?:bun|pnpm|yarn)\\s+add\\s+|npm\\s+(?:install|i)\\s+|npx\\s+expo\\s+install\\s+)${escaped}(?=$|\\s)`,
    'gm',
  );
  const optional = ['bun.lock', 'src/context/config.ts', 'example/README.md'].filter((path) =>
    existsSync(join(root, path)),
  );
  const sources = [
    'README.md',
    'tests/consumer/web.tsx',
    'tests/consumer/native.tsx',
    'tests/consumer/esm.mts',
    'tests/consumer/cjs.cts',
  ];
  const updates = [...sources, ...optional].map((path) => {
    const target = join(root, path);
    const original = readFileSync(target, 'utf8');

    if (path === 'bun.lock') {
      return {
        target,
        text: original.replace(`"name": "${currentName}"`, `"name": "${name}"`),
      };
    }

    if (path.endsWith('.md')) {
      return {
        target,
        text: original
          .replace(headingReference, `$1${name}`)
          .replace(installReference, `$1${name}`)
          .replace(codeReference, `$1${name}`),
      };
    }

    return {
      target,
      text: original.replace(codeReference, `$1${name}`),
    };
  });

  // The example is free to grow new files, so its sources are discovered and only the ones that change are touched.
  const exampleRoot = join(root, 'example');
  const exampleUpdates = (existsSync(exampleRoot) ? collectSources(exampleRoot) : [])
    .map((path) => {
      const target = join(exampleRoot, path);
      const original = readFileSync(target, 'utf8');

      return { path, target, original, text: original.replace(codeReference, `$1${name}`) };
    })
    .filter(({ original, text }) => text !== original);

  for (const { target, text } of [...updates, ...exampleUpdates]) {
    writeFileSync(target, text);
  }

  writeFileSync(file, `${JSON.stringify({ ...pkg, name }, null, 2)}\n`);

  const targets = ['package.json', ...sources, ...optional.filter((path) => path.startsWith('src/'))];
  execFileSync(process.execPath, ['--no-script', 'fmt', ...targets], {
    cwd: root,
  });

  const exampleFormatted = [
    ...optional.filter((path) => path.startsWith('example/')).map((path) => path.slice('example/'.length)),
    ...exampleUpdates.map(({ path }) => path),
  ];

  if (exampleFormatted.length) {
    execFileSync(process.execPath, ['--no-script', 'fmt', ...exampleFormatted], {
      cwd: exampleRoot,
    });
  }
}

if (import.meta.main) {
  if (process.argv.length !== 3) {
    throw new Error('Usage: bun run rename-package <new-package-name>');
  }

  renamePackage(process.argv[2]);
}
