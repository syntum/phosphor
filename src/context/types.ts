import type { Context, createContext } from 'react';

import type { CONTEXT_KEY } from './config.js';

export type ContextFactory = typeof createContext;

export type ContextRegistry<TKey extends symbol, TProps> = Partial<
  Record<TKey, WeakMap<ContextFactory, Context<TProps>>>
>;

export type GlobalRegistry<TProps> = typeof globalThis & ContextRegistry<typeof CONTEXT_KEY, TProps>;

export type ContextConsumerInput<TInput> = Record<string, never> extends TInput ? TInput : never;
