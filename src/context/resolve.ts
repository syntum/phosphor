import type { Context } from 'react';

import type { IconProps } from '../web/types.js';
import { CONTEXT_KEY, emptyContext } from './config.js';
import type { ContextFactory, GlobalRegistry } from './types.js';

export function resolveIconContext(createContextFn: ContextFactory): Context<IconProps> {
  const contexts = ((globalThis as GlobalRegistry<IconProps>)[CONTEXT_KEY] ??= new WeakMap());
  let context = contexts.get(createContextFn);

  if (!context) {
    contexts.set(createContextFn, (context = createContextFn<IconProps>(emptyContext)));
  }

  return context;
}
