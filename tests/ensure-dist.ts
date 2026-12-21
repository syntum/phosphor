import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

function newestMtime(entry: string): number {
  const stat = statSync(entry);

  if (!stat.isDirectory()) {
    return stat.mtimeMs;
  }

  let latest = stat.mtimeMs;

  for (const child of readdirSync(entry)) {
    latest = Math.max(latest, newestMtime(join(entry, child)));
  }

  return latest;
}

const outputs = ['dist/esm/index.js', 'dist/cjs/index.js', 'dist/esm/package.json', 'dist/cjs/package.json'];
const builtAt = outputs.every(existsSync) ? Math.min(...outputs.map((file) => statSync(file).mtimeMs)) : 0;
const sourceAt = Math.max(newestMtime('package.json'), newestMtime('src'), newestMtime('scripts'));

if (builtAt < sourceAt) {
  execFileSync(process.execPath, ['scripts/build.ts'], { stdio: 'inherit' });
}
