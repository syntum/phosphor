# `@syntum/phosphor` Example

Universal Expo SDK 58 showcase for [`@syntum/phosphor`](../README.md) across Web, iOS and Android, organized with [Feature-Sliced Design](https://feature-sliced.design/).

## Structure

```text
src/
  index.ts               Expo root component registration
  App.tsx                Responsive screen layout composing feature slices
  features/
    header/              Package title and live version badge
    weight-grid/         Interactive six-weight matrix with color and size pickers
    subpaths/            Default, fixed-weight and alias subpath imports
    icon-context/        Inherited IconContext styling and local prop overrides
    transforms/          Horizontal mirroring combined with outer SVG rotation
    motion-ref/          Native-driver Animated pulse loop and forwarded SVG ref check
  shared/
    config/              Theme tokens (theme.ts) and weight samples (weights.ts)
    lib/                 Cross-platform selection attributes and SVG ref type guard
    ui/                  Card and Sample layout primitives
tests/                   React Native SVG smoke tests against real RNSVG host views
```

Cross-layer imports resolve strictly through each slice's public `index.ts` barrel via `@/features/*` and `@/shared/*` (`tsconfig.json` `paths`, supported natively by TypeScript, Bun and Expo Metro). Each glyph is imported from its own subpath (`@syntum/phosphor/icons/*`, `@syntum/phosphor/regular/*`, `@syntum/phosphor/duotone/*`, `@syntum/phosphor/fill/*`) to keep Metro's dependency graph minimal, and `src/features/header` reads the package name and version directly from `@syntum/phosphor/package.json`.

## Setup

Build and pack `@syntum/phosphor` from the repository root first:

```sh
bun i --frozen-lockfile
bun run pack:example
```

Install the example dependencies and attach `../syntum-phosphor.tgz`:

```sh
cd example
bun i --frozen-lockfile
bun run add:tarball
```

`add:tarball` installs the packed archive with `bun add --no-save` through a temporary cache directory so `package.json` and `bun.lock` stay untouched across local rebuilds. Re-run `bun run pack:example` in the root and `bun run add:tarball` in `example/` after changing library code.

## Development

Start the Expo dev server from `example/`:

```sh
bun run start
bun run web
bun run ios
bun run android
```

## Verification

Run formatting, lint, typechecking, native-condition tests (`--conditions=react-native` against real `react-native-svg`) and production Metro bundle exports for iOS, Android and Web:

```sh
bun run check
bun run test
bun run export:check
```

Apply lint autofixes and format/sort imports:

```sh
bun run check:fix
```

## License

[MIT](./LICENSE)
