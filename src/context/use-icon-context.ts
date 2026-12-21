import { emptyContext } from './config.js';
import { createContextHook } from './create.js';
import { IconContext } from './icon-context.js';
import type { ContextConsumerInput } from './types.js';

const useContext = createContextHook(IconContext);

export function useIconContext<TInput extends object, TResult>(
  format: (context: ContextConsumerInput<TInput>) => TResult,
): TResult | undefined {
  const value = useContext();

  if (!value || value === emptyContext) {
    return undefined;
  }

  return format(value as ContextConsumerInput<TInput>);
}
