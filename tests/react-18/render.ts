import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import type { LoadedPackageModule, PackageName } from '../types';

const require = createRequire(import.meta.url);
const { name } = require('../../package.json') as PackageName;

// The peer range starts at React 18.0.0, so this consumer installs exactly that release.
assert.match(React.version, /^18\.0\.0(?:-|$)/);

const cjs = require(name) as LoadedPackageModule;
const cjsFixed = require(`${name}/regular/House`) as LoadedPackageModule;
const esm = (await import(name)) as LoadedPackageModule;
const esmFixed = (await import(`${name}/regular/House`)) as LoadedPackageModule;

for (const Icon of [cjs.HouseIcon, cjsFixed.default, esm.HouseIcon, esmFixed.default]) {
  const html = renderToStaticMarkup(React.createElement(Icon, { alt: 'Home', size: 20 }));

  assert.match(html, /^<svg /);
  assert.ok(html.includes('aria-label="Home"'));
  assert.ok(html.includes('width="20"'));
  assert.ok(html.includes('<path d="M'));
}

// A CommonJS icon under the ES module provider: both formats must share one context on React 18 too.
const inherited = renderToStaticMarkup(
  React.createElement(
    esm.IconContext.Provider,
    { value: { color: 'tomato', weight: 'duotone' } },
    React.createElement(cjs.HouseIcon),
  ),
);

assert.ok(inherited.includes('color="tomato"'));
assert.equal(inherited.split('<path').length - 1, 2);
