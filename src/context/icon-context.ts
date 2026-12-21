import type { ConsumerProps, Context, PropsWithChildren } from 'react';

import { createContext } from '../core/instance.js';
import type { IconProps } from '../web/types.js';
import { emptyContext } from './config.js';
import { resolveIconContext } from './resolve.js';

function createServerContext(): Context<IconProps> {
  const ServerContext = ({ children }: PropsWithChildren) => children;
  ServerContext.Provider = ServerContext;
  ServerContext.Consumer = ({ children }: ConsumerProps<IconProps>) => children(emptyContext);

  return ServerContext as unknown as Context<IconProps>;
}

export const IconContext: Context<IconProps> =
  typeof createContext === 'function' ? resolveIconContext(createContext) : createServerContext();
