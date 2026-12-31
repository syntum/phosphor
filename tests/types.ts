import type { ComponentType, Context, ReactElement, ReactNode } from 'react';

export type ActEnvironmentFlag = {
  IS_REACT_ACT_ENVIRONMENT?: boolean;
};

export type ActGlobal = typeof globalThis & ActEnvironmentFlag;

export type UrlField = {
  url: string;
};

export type RepositoryField = UrlField & {
  type?: string;
};

export type PackageName = {
  name: string;
  repository?: RepositoryField;
};

export type PackageManifest = {
  bugs: UrlField;
  compilerOptions?: Record<string, unknown>;
  dependencies?: Record<string, string>;
  devDependencies: Record<string, string>;
  exports: Record<string, unknown>;
  homepage: string;
  name: string;
  packageManager: string;
  peerDependencies: Record<string, string>;
  repository: RepositoryField;
  type?: string;
};

export type WorkspaceManifest = {
  dependencies?: Record<string, string>;
  packageManager?: string;
};

export type LazyBarrelMetrics = {
  afterDefs: number;
  afterIcons: number;
  beforeDefs: number;
  beforeIcons: number;
  displayName: string;
  exportCount: number;
};

export type ResolveHookResult = {
  shortCircuit?: boolean;
  url: string;
};

export type NextResolve = (specifier: string, context: unknown) => ResolveHookResult;

export type ModuleHooks = {
  resolve: (specifier: string, context: unknown, nextResolve: NextResolve) => ResolveHookResult;
};

export type NodeModuleWithHooks = {
  registerHooks: (hooks: ModuleHooks) => void;
};

export type LoaderPayload = {
  aliases: readonly [string, string][];
  weights: readonly string[];
};

export type PathProps = {
  d?: string;
  fill?: string;
  opacity?: number;
};

export type SvgContainerProps = {
  children?: ReactNode;
  color?: string;
  viewBox?: string;
  width?: number | string;
};

export type ElementProps = PathProps & SvgContainerProps;

export type RenderedSvgNode = {
  type: string;
  props: ElementProps;
  children: RenderedSvgNode[];
};

export type ForwardRefIconMeta = {
  displayName?: string;
  render: (props: Record<string, unknown>, ref: null) => ReactElement<ElementProps>;
};

export type ForwardRefRenderIcon = ComponentType<Record<string, unknown>> & ForwardRefIconMeta;

export type ServerConsumerProps = {
  children: (value: Record<string, unknown>) => Record<string, unknown>;
};

export type ServerProviderProps = {
  children?: ReactNode;
  value?: Record<string, unknown>;
};

export type ServerCallableProvider = (props: ServerProviderProps) => ReactNode;

export type UniversalContextMeta = {
  (props: ServerProviderProps): ReactNode;
  Consumer: (props: ServerConsumerProps) => Record<string, unknown>;
  Provider: ComponentType<ServerProviderProps> & ServerCallableProvider;
};

export type UniversalContext = Context<Record<string, unknown>> & UniversalContextMeta;

export type ContextRegistryMap = Map<unknown, UniversalContext>;

export type NamedPackageExports = {
  House: ForwardRefRenderIcon;
  HouseIcon: ForwardRefRenderIcon;
  IconContext: UniversalContext;
  default: ForwardRefRenderIcon;
};

export type LoadedPackageModule = Record<string, ForwardRefRenderIcon> & NamedPackageExports;

export type ModuleLoader = (specifier: string) => Promise<LoadedPackageModule> | LoadedPackageModule;
