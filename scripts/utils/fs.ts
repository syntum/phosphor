import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import type { ListFilesOptions } from '../types';

export function toPosixPath(path: string): string {
  return path.replace(/\\/g, '/');
}

function walkDirectory(root: string, normalizedRoot: string, prefix: string, options: ListFilesOptions): string[] {
  return readdirSync(join(root, prefix), { withFileTypes: true }).flatMap((entry) => {
    const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;

    if (entry.isDirectory()) {
      if (options.ignoreDirectory?.(entry.name)) {
        return [];
      }

      return walkDirectory(root, normalizedRoot, relativePath, options);
    }

    if (!entry.isFile()) {
      return [];
    }

    if (options.filter && !options.filter(relativePath)) {
      return [];
    }

    return [options.withRoot ? `${normalizedRoot}/${relativePath}` : relativePath];
  });
}

export function listFiles(directory: string, options: ListFilesOptions = {}): string[] {
  if (!existsSync(directory)) {
    return [];
  }

  const normalizedRoot = toPosixPath(directory).replace(/\/+$/, '');

  return walkDirectory(directory, normalizedRoot, '', options);
}
