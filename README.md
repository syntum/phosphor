# @syntum/phosphor

[![npm version](https://img.shields.io/npm/v/%40syntum%2Fphosphor?color=192824&label=npm)](https://www.npmjs.com/package/@syntum/phosphor)
[![CI](https://img.shields.io/github/actions/workflow/status/syntum/phosphor/ci.yml?branch=main&label=CI)](https://github.com/syntum/phosphor/actions/workflows/ci.yml)
[![Provenance](https://img.shields.io/badge/SLSA-provenance-166534)](https://www.npmjs.com/package/@syntum/phosphor#provenance)
[![License: MIT](https://img.shields.io/npm/l/%40syntum%2Fphosphor?color=586962)](./LICENSE)

1,512 universal [Phosphor icons](https://phosphoricons.com/) (`@phosphor-icons/core` v2.1.1) for React Web, server rendering, React Server Components and React Native. Each icon comes in six weights and forwards its ref to the underlying SVG.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/syntum/phosphor/main/.github/hero-dark.svg">
  <img alt="Phosphor icon weights preview for React and React Native" src="https://raw.githubusercontent.com/syntum/phosphor/main/.github/hero-light.svg" width="100%">
</picture>

## Why `@syntum/phosphor`?

- **One package, native renderers:** emits clean inline `<svg>` on Web, SSR and RSC (no React Native dependencies installed on Web) and `react-native-svg` on iOS and Android via `#renderer` and `#platform-types` conditions.
- **Small bundles & Metro subpaths:** `< 7.7 KB` minified (`3.3 KB` gzip) on Web and `< 5.8 KB` (`2.6 KB` gzip) on Native from the root barrel (`"sideEffects": false`). A fixed-weight subpath such as `@syntum/phosphor/regular/House` drops that to `< 6.1 KB` Web and `< 4.3 KB` Native, and subpath imports in Metro load ~15 modules instead of ~3,000.
- **RSC, SSR & Jest ready:** works in Next.js Server Components without `"use client"` wrappers, and `require('@syntum/phosphor')` loads icons on demand through lazy CommonJS property getters.
- **Two-tone duotone & shared props:** customize `duotoneColor` and `duotoneOpacity` independently, and share `IconContext`, `mirrored`, `onPress`, `testID` and `alt` across Web and React Native.
- **`react-native-svg` fixes built in:** draws `style` opacity once (`0.5` instead of `0.25`), including under `useNativeDriver` animations; merges provider and icon `style` arrays without doubling `transform`; and maps `aria-label`, `aria-labelledby` and `aria-hidden` to native accessibility props.

## React and Vite

Install in a React 18+ project. Web apps only need React and the package.

```sh
bun add @syntum/phosphor
npm i @syntum/phosphor
pnpm add @syntum/phosphor
yarn add @syntum/phosphor
```

```tsx
import { HouseIcon } from '@syntum/phosphor';

export const HomeLink = () => (
  <a href='/' style={{ color: '#166534' }}>
    <HouseIcon weight='bold' /> Home
  </a>
);
```

Web icons render inline `<svg>` elements. By default they inherit the text color and scale with the font size. The icon above is decorative because the link already has a visible label.

## SSR and Next.js App Router

Use a direct subpath in a Next.js Server Component to load just the icon and weight you need.

```tsx
import HouseIcon from '@syntum/phosphor/regular/House';

export const Page = () => (
  <main>
    <a href='/'>
      <HouseIcon size={24} title='Home' />
    </a>
  </main>
);
```

For migrations that use barrel imports, `@syntum/phosphor/ssr` re-exports the root API.

In the React Server Components runtime, context APIs may be unavailable. In that case the provider passes children through and icons use explicit props and platform defaults. Put event handlers and interactive providers in a Client Component with `"use client"`.

## React Native

Use React 18+, React Native 0.79+ and `react-native-svg` 15.8+. In Expo, install the package and let the Expo CLI choose the SVG version for your SDK.

```sh
bun add @syntum/phosphor
npm i @syntum/phosphor
pnpm add @syntum/phosphor
yarn add @syntum/phosphor
```

```sh
npx expo install react-native-svg
```

For a bare React Native app, install both packages, install pods for iOS and rebuild the native app.

```sh
bun add @syntum/phosphor react-native-svg
npm i @syntum/phosphor react-native-svg
pnpm add @syntum/phosphor react-native-svg
yarn add @syntum/phosphor react-native-svg
```

```sh
npx pod-install
```

```tsx
import HouseIcon from '@syntum/phosphor/icons/House';

export const HomeIcon = () => <HouseIcon size={28} color='#166534' weight='fill' alt='Home' />;
```

Use a resolver with package exports and imports enabled. Native builds select the `react-native` condition.

## TypeScript

Use TypeScript 5.4+ with `moduleResolution` set to `"bundler"`, `"node16"` or `"nodenext"`. Add `"react-native"` to `compilerOptions.customConditions` for native projects. Web-only projects should omit that condition.

Native refs point to `Svg` and Web refs point to `SVGSVGElement`. In an Expo Universal app, `expo/tsconfig.base` selects native declarations for every platform. TypeScript therefore types the ref as `Svg` even on Web, where React attaches an `SVGSVGElement` at runtime.

## Imports

`House` and `HouseIcon` are the same component. CommonJS barrels expose lazy property getters so `require('@syntum/phosphor')` loads icons on demand, while direct subpath imports remain recommended for Metro and fastest TypeScript/bundler resolution. Choose a fixed weight to include only that weight's paths.

| Import path                      | Exports                                                                     |
| -------------------------------- | --------------------------------------------------------------------------- |
| `@syntum/phosphor`               | All icons, types, context and factories                                     |
| `@syntum/phosphor/ssr`           | Same API as the root                                                        |
| `@syntum/phosphor/icons/House`   | One icon with all six weights                                               |
| `@syntum/phosphor/regular/House` | One icon locked to regular                                                  |
| `@syntum/phosphor/bold`          | All bold icons, context and types                                           |
| `@syntum/phosphor/lib`           | `IconContext`, `IconBase`, `createIcon`, `createSingleWeightIcon` and types |

```tsx
import { HeartIcon } from '@syntum/phosphor/fill';
import HouseIcon from '@syntum/phosphor/icons/House';
import RegularHouse from '@syntum/phosphor/regular/House';
```

Replace `House` with any icon name and `regular` with any weight. Fixed imports keep their weight even when a provider or local prop requests another weight.

## Props

| Prop                                      | Behavior                                                                                       |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `weight`                                  | `thin`, `light`, `regular` (default), `bold`, `fill` or `duotone`                              |
| `size`                                    | Both dimensions, defaulting to `1em` on Web and `24` on native                                 |
| `width`, `height`                         | Override each dimension separately. Local size takes precedence over provider dimensions.      |
| `color`                                   | Defaults to `currentColor` on Web and `#000` on native                                         |
| `fill`                                    | Primary path fill, defaulting to `currentColor` on both platforms. CSS can override it on Web. |
| `duotoneColor`                            | Secondary layer color, inherited from the primary fill by default                              |
| `duotoneOpacity`                          | Secondary layer opacity from 0 to 1, using the original path opacity when omitted              |
| `mirrored`                                | Flip horizontally around the view box center, preserving outer transforms                      |
| `alt`, `accessibilityLabel`, `aria-label` | Accessible name. Local labels win over all provider labels.                                    |
| `title`                                   | Web SVG title or fallback native accessible name                                               |

Pass standard SVG props on Web and `react-native-svg` props on native. A local alias always takes precedence over a provider value.

- **Web accessibility:** an unlabeled icon is hidden from assistive technology by default. A label, title or `aria-labelledby` gives a visible icon the `img` role unless you supply a role. Explicit `aria-hidden={false}` is preserved, and `accessible={false}` hides a labeled icon by default.
- **Decorative override:** pass `alt=""` or `title=""` to mark an icon as decorative and suppress an inherited accessible name.
- **Cross-platform interaction & roles:** shared components can use `testID` and `onPress`, which map to `data-testid` and `onClick` on Web. On Web, `disabled` removes that click handler (whether passed as `onPress` or `onClick`) while letting the click bubble and keeping other event handlers active. Web maps native roles `image`, `imagebutton`, `togglebutton`, `header` and `tabbar` to `img`, `button`, `button`, `heading` and `tablist`.
- **Native `style` dimensions & opacity:** on native, `style` width and height count as local dimensions (yielding to local `size`, `width` and `height`, and outranking provider dimensions). An opacity in `style` is forwarded to `react-native-svg` as its `opacity` prop so it is drawn once instead of twice, including when animated by the native driver. As with CSS on Web, `style` opacity takes precedence over the `opacity` prop, except that a local prop still replaces a provider's style.

## Context and duotone

```tsx
import { HeartIcon, IconContext } from '@syntum/phosphor';

export const Favorites = () => (
  <IconContext.Provider value={{ size: 28, weight: 'duotone', color: '#be123c' }}>
    <HeartIcon alt='Saved' duotoneColor='#fb7185' duotoneOpacity={0.6} />
    <HeartIcon alt='Pinned' weight='fill' />
  </IconContext.Provider>
);
```

## Animation

On Web, apply a CSS transition to the outer SVG. The inner mirror transform remains independent.

```tsx
import { HeartIcon } from '@syntum/phosphor';

type Props = {
  saved: boolean;
};

export const Favorite = ({ saved }: Props) => (
  <HeartIcon
    weight={saved ? 'fill' : 'regular'}
    alt={saved ? 'Saved' : 'Unsaved'}
    style={{
      transition: 'transform 160ms',
      transform: saved ? 'scale(1.2)' : 'scale(1)',
    }}
  />
);
```

On native, wrap the icon with `Animated.createAnimatedComponent`. This example interpolates the color on the JS thread.

```tsx
import HeartIcon from '@syntum/phosphor/fill/Heart';
import { useEffect, useRef } from 'react';
import { Animated } from 'react-native';

const AnimatedHeart = Animated.createAnimatedComponent(HeartIcon);

export const SavedHeart = () => {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 400,
      useNativeDriver: false,
    });
    animation.start();

    return () => animation.stop();
  }, [progress]);

  const color = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['#64748b', '#be123c'],
  });

  return <AnimatedHeart alt='Saved' color={color} />;
};
```

## Development

Use Bun 1.5.0+ and Node.js 22.18+ (for dual-runtime Node loader checks and Expo Metro export verification).

```sh
bun i --frozen-lockfile
bun run build
bun run check
bun run check:fix
bun test
```

The handwritten library lives in `src/`. The build generates icon modules from `@phosphor-icons/core` directly in `dist/` and emits ESM, CommonJS and TypeScript declarations. Root `format` and `check:fix` cover both the library and `example/`.

- **Expo universal showcase ([`example/`](./example/README.md)):** organized with [Feature-Sliced Design](https://feature-sliced.design/) (`src/features/*` and `src/shared/*`). Run `bun run pack:example` in the root to write `syntum-phosphor.tgz`, then run `bun i --frozen-lockfile`, `bun run add:tarball`, `bun run check`, `bun run test` and `bun run export:check` in `example/` (`add:tarball` installs the archive with `bun add --no-save` through a throwaway cache directory, keeping it out of `package.json` and `bun.lock`).
- **React 18 peer-floor check (`tests/react-18/`):** after `bun run pack:example`, run `bun i --frozen-lockfile`, `bun run add:tarball` and `bun run test` in `tests/react-18/` to render the packed ESM and CommonJS entrypoints on React 18.0.0.

## License and attribution

[MIT](./LICENSE). Syntum maintains this universal package. The original [Phosphor Icons](https://github.com/phosphor-icons/core) artwork by Helena Zhang and Tobias Fried is used under the MIT license.

Copyright (c) 2026 Syntum

Copyright (c) 2023 Phosphor Icons
