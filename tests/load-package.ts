import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import React from 'react';
import type { TestInstance } from 'test-renderer';

import type {
  ActGlobal,
  ContextRegistryMap,
  ElementProps,
  ForwardRefRenderIcon,
  LoadedPackageModule,
  LoaderPayload,
  ModuleLoader,
  PackageName,
  PathProps,
  RenderedSvgNode,
} from './types';

const { createContext, useContext } = React;
const require = createRequire(import.meta.url);
const { name } = require('../package.json') as PackageName;
const [mode, data] = process.argv.slice(2);
const { aliases, weights } = JSON.parse(data) as LoaderPayload;
const server = mode === 'react-server';
const host = mode === 'react-native' ? 'Svg' : 'svg';
const renderer = server ? null : await import('test-renderer');
const actGlobal: ActGlobal = globalThis;
actGlobal.IS_REACT_ACT_ENVIRONMENT = true;

function toJsonNode(instance: TestInstance | string | undefined): RenderedSvgNode {
  assert.ok(typeof instance === 'object' && instance !== null);

  return instance.toJSON() as unknown as RenderedSvgNode;
}

if (server) {
  assert.equal(typeof createContext, 'undefined');
  assert.equal(typeof useContext, 'undefined');
}

const esmLib = (await import(`${name}/lib`)) as LoadedPackageModule;
const cjsLib = require(`${name}/lib`) as LoadedPackageModule;
const esmContext = esmLib.IconContext;
const cjsContext = cjsLib.IconContext;
const contextKey = Symbol.for(`${name}/v1/IconContext`);
const registry = Reflect.get(globalThis, contextKey) as ContextRegistryMap | undefined;

if (server) {
  assert.equal(registry, undefined);
} else {
  assert.ok(renderer);
  assert.equal(esmContext, cjsContext);
  assert.equal(registry?.get(createContext), esmContext);

  const { default: House } = (await import(`${name}/icons/House`)) as LoadedPackageModule;
  const mixed = renderer.createRoot();

  React.act(() => {
    mixed.render(
      React.createElement(
        cjsContext.Provider,
        { value: { color: 'tomato', size: 32 } },
        React.createElement(House, { color: undefined, size: undefined }),
      ),
    );
  });

  const mixedSvg = toJsonNode(mixed.container.children[0]);
  assert.equal(mixedSvg.props.color, 'tomato');
  assert.equal(mixedSvg.props.width, 32);

  React.act(() => {
    mixed.unmount();
  });
}

function serverPaths(node: unknown): PathProps[] {
  if (node == null || typeof node === 'boolean') {
    return [];
  }

  if (Array.isArray(node)) {
    return node.flatMap(serverPaths);
  }

  assert.ok(React.isValidElement<ElementProps>(node));

  if (node.type === 'path') {
    assert.ok(typeof node.props.d === 'string');
    assert.match(node.props.d, /^M/);

    return [node.props];
  }

  assert.ok(node.type === 'svg' || node.type === 'g');

  return serverPaths(node.props.children);
}

function verifyIcon(Icon: ForwardRefRenderIcon, weight = 'duotone') {
  const props = { color: 'red', weight: 'duotone', duotoneColor: 'gold' };
  const primary = host === 'Svg' ? 'currentColor' : undefined;
  const fills = weight === 'duotone' ? ['gold', primary] : [primary];

  if (server) {
    const svg = Icon.render({ ...props, mirrored: true }, null);
    assert.equal(svg.type, 'svg');
    assert.equal(svg.props.color, 'red');
    assert.equal(svg.props.fill, 'currentColor');
    assert.equal(svg.props.viewBox, '0 0 256 256');

    const paths = serverPaths(svg);
    assert.deepEqual(
      paths.map((path) => path.fill),
      fills,
    );
    assert.deepEqual(
      paths.map((path) => path.opacity),
      weight === 'duotone' ? [0.2, undefined] : [undefined],
    );

    return;
  }

  assert.ok(renderer);
  const tree = renderer.createRoot();
  React.act(() => {
    tree.render(React.createElement(Icon, props));
  });

  const svg = toJsonNode(tree.container.children[0]);
  assert.equal(svg.type, host);
  assert.equal(svg.props.color, 'red');
  assert.ok(svg.children.length > 0);

  if (host === 'svg') {
    assert.equal(svg.props.fill, 'currentColor');
  }

  assert.deepEqual(
    svg.children.map((path) => path.props.fill),
    fills,
  );

  React.act(() => {
    tree.unmount();
  });
}

const loaders: readonly [string, ModuleLoader][] = [
  ['esm', (spec) => import(spec) as Promise<LoadedPackageModule>],
  ['cjs', (spec) => require(spec) as LoadedPackageModule],
];

for (const [dir, load] of loaders) {
  const all = await load(name);
  const ssr = await load(`${name}/ssr`);
  const lib = await load(`${name}/lib`);
  const built = await load(`../dist/${dir}/index.js`);
  assert.equal(all.HouseIcon, built.HouseIcon);
  assert.equal(all.HouseIcon.displayName, 'HouseIcon');
  assert.equal(all.HouseIcon, all.House);
  assert.equal(all.IconContext, lib.IconContext);
  assert.equal(ssr.House, all.House);
  verifyIcon(all.HouseIcon);
  verifyIcon(ssr.House);

  if (server) {
    assert.equal(typeof lib.IconContext, 'function');
    assert.equal(lib.IconContext({ value: { size: 32 }, children: 'child' }), 'child');
    assert.equal(lib.IconContext.Provider({ children: 'child' }), 'child');

    const element = React.createElement(lib.IconContext, { value: { size: 32 } }, React.createElement(all.HouseIcon));
    assert.equal(element.type, lib.IconContext);

    const defaults = lib.IconContext.Consumer({ children: (value) => value });
    assert.ok(Object.isFrozen(defaults));
    assert.deepEqual(defaults, {});
  } else {
    assert.ok(renderer);

    function CheckDefaults() {
      const defaults = useContext(lib.IconContext);
      assert.ok(Object.isFrozen(defaults));
      assert.deepEqual(defaults, {});

      return null;
    }

    const tree = renderer.createRoot();
    React.act(() => {
      tree.render(React.createElement(CheckDefaults));
    });
    React.act(() => {
      tree.unmount();
    });
  }

  for (const folder of ['icons', 'regular']) {
    const direct = await load(`../dist/${dir}/${folder}/House.js`);
    const subpath = await load(`${name}/${folder}/House`);
    const barrel = folder === 'icons' ? all : await load(`${name}/regular`);
    assert.equal(direct.default, direct.HouseIcon);
    assert.equal(subpath.default, barrel.House);
    assert.equal(direct.House, subpath.HouseIcon);
    assert.equal(barrel.IconContext, all.IconContext);
    verifyIcon(subpath.default, folder === 'icons' ? 'duotone' : folder);

    for (const [original, alias] of aliases) {
      const proxy = await load(`${name}/${folder}/${alias}`);
      assert.ok(barrel[original]);
      assert.equal(barrel[alias], barrel[original]);
      assert.equal(barrel[`${alias}Icon`], proxy.default);
      assert.equal(proxy[`${alias}Icon`], barrel[original]);
      assert.equal(proxy[alias], proxy.default);
    }
  }

  for (const weight of weights) {
    const fixed = await load(`${name}/${weight}/House`);
    assert.equal(fixed.HouseIcon.displayName, `House${weight[0].toUpperCase()}${weight.slice(1)}Icon`);
    assert.notEqual(fixed.HouseIcon, all.HouseIcon);
    verifyIcon(fixed.HouseIcon, weight);
  }
}
