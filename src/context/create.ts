import type { Context } from 'react';

import { useContext } from '../core/instance.js';
import { emptyContext } from './config.js';

// Choose once per renderer so the hook order is stable, including on React Server.
export function createContextHook<T extends object>(context: Context<T>): () => T {
  return typeof useContext === 'function' && '$$typeof' in context
    ? () => useContext(context)
    : () => emptyContext as T;
}
