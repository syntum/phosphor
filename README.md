# @syntum/phosphor

1,512 [Phosphor icons](https://phosphoricons.com/) (`@phosphor-icons/core` v2.1.1) for React, server rendering, React Server Components and React Native. Each icon comes in six weights and forwards its ref to the underlying SVG.

## React and Vite

Install in a React 18+ project. Web apps only need React and the package.

```sh
bun add @syntum/phosphor
```

```tsx
import { HouseIcon } from '@syntum/phosphor';

export function HomeLink() {
  return (
    <a href='/' style={{ color: '#166534' }}>
      <HouseIcon weight='bold' /> Home
    </a>
  );
}
```

Web icons render inline `<svg>` elements. By default they inherit the text color and scale with the font size. The icon above is decorative because the link already has a visible label.

## SSR and Next.js App Router

Use a direct subpath in a Next.js Server Component to load just the icon and weight you need.

```tsx
import HouseIcon from '@syntum/phosphor/regular/House';

export default function Page() {
  return (
    <main>
      <a href='/'>
        <HouseIcon size={24} title='Home' />
      </a>
    </main>
  );
}
```

For migrations that use barrel imports, `@syntum/phosphor/ssr` re-exports the root API.

In the React Server Components runtime, context APIs may be unavailable. In that case the provider passes children through and icons use explicit props and platform defaults. Put event handlers and interactive providers in a Client Component with `"use client"`.

## React Native

Use React 18+, React Native 0.79+ and `react-native-svg` 15+. In Expo, let the Expo CLI choose the SVG version for your SDK.

```sh
bun add @syntum/phosphor
npx expo install react-native-svg
```

For a bare React Native app, install both packages, install pods for iOS and rebuild the native app.

```sh
bun add @syntum/phosphor react-native-svg
npx pod-install
```

```tsx
import HouseIcon from '@syntum/phosphor/icons/House';

export function HomeIcon() {
  return <HouseIcon size={28} color='#166534' weight='fill' alt='Home' />;
}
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

Pass standard SVG props on Web and `react-native-svg` props on native. On Web, an unlabeled icon is hidden from assistive technology by default. A label, title or `aria-labelledby` gives a visible icon the image role unless you supply a role. Explicit `aria-hidden={false}` is preserved. Shared components can use `testID` and `onPress`, which map to `data-testid` and `onClick` on Web. On Web, `disabled` removes that click handler whether it was passed as `onPress` or `onClick`. The click still bubbles and other event handlers stay active. A local alias takes precedence over a provider value. On native, `style` width and height count as local dimensions: they yield to local `size`, `width` and `height` and take precedence over provider dimensions. On native, an opacity in `style` is handed to `react-native-svg` as its `opacity` prop, because `react-native-svg` applies a style opacity twice. The icon draws it once, as on Web, also when the native driver animates it. Web maps the native roles `image`, `imagebutton`, `togglebutton`, `header` and `tabbar` to `img`, `button`, `button`, `heading` and `tablist`.

Use `alt=""` or `title=""` to mark an icon as decorative and suppress an inherited accessible name. On Web, `accessible={false}` hides a labeled icon from assistive technology by default.

## Context and duotone

```tsx
import HeartIcon from '@syntum/phosphor/icons/Heart';
import { IconContext } from '@syntum/phosphor/lib';

export function Favorites() {
  return (
    <IconContext.Provider value={{ size: 28, weight: 'duotone', color: '#be123c' }}>
      <HeartIcon alt='Saved' duotoneColor='#fb7185' duotoneOpacity={0.6} />
      <HeartIcon alt='Pinned' weight='fill' />
    </IconContext.Provider>
  );
}
```

## Animation

On Web, apply a CSS transition to the outer SVG. The inner mirror transform remains independent.

```tsx
import HeartIcon from '@syntum/phosphor/icons/Heart';

export function Favorite({ saved }: FavoriteProps) {
  return (
    <HeartIcon
      weight={saved ? 'fill' : 'regular'}
      alt={saved ? 'Saved' : 'Unsaved'}
      style={{
        transition: 'transform 160ms',
        transform: saved ? 'scale(1.2)' : 'scale(1)',
      }}
    />
  );
}

type FavoriteProps = { saved: boolean };
```

On native, wrap the icon with `Animated.createAnimatedComponent`. This example interpolates the color on the JS thread.

```tsx
import HeartIcon from '@syntum/phosphor/fill/Heart';
import { useEffect, useRef } from 'react';
import { Animated } from 'react-native';

const AnimatedHeart = Animated.createAnimatedComponent(HeartIcon);

export function SavedHeart() {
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
}
```

## Development

Use Bun 1.5.0+ and Node.js 22.18+ (for dual-runtime Node loader checks and Expo Metro export verification).

```sh
bun install --frozen-lockfile
bun run build
bun run check
bun run check:fix
bun test
```

The handwritten library lives in `src/`. The build generates icon modules from `@phosphor-icons/core` directly in `dist/` and emits ESM, CommonJS and TypeScript declarations. To test the Expo SDK 58 example against a real packed tarball, run `bun run pack:example` to write `syntum-phosphor.tgz`, then run `bun install --frozen-lockfile`, `bun run add:tarball`, `bun run check`, `bun run test` and `bun run export:check` in `example/`. The tarball is rebuilt on every run, so the example keeps it out of `package.json` and `bun.lock`. `bun run add:tarball` installs it with `bun add --no-save` through a throwaway cache directory, and running it again after a new `bun run pack:example` replaces the installed copy. `tests/react-18/` checks the lower end of the React peer range the same way: run `bun install --frozen-lockfile`, `bun run add:tarball` and `bun run test` there to render the packed package on React 18.0.0.

## License and attribution

[MIT](./LICENSE). Syntum maintains this universal package. The original [Phosphor Icons](https://github.com/phosphor-icons/core) artwork by Helena Zhang and Tobias Fried is used under the MIT license.

Copyright (c) 2026 Syntum

Copyright (c) 2023 Phosphor Icons
