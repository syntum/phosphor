import { createRequire } from 'node:module';
import { dirname, posix, resolve } from 'node:path';

import { toPosixPath } from '../utils/fs';

const require = createRequire(import.meta.url);

const coreRoot = toPosixPath(resolve(dirname(require.resolve('@phosphor-icons/core')), '..'));

export const coreAssetsDir = posix.join(coreRoot, 'assets');
