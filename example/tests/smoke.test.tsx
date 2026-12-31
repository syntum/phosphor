import { afterEach, expect, test } from 'bun:test';
import { createRequire } from 'node:module';
import { CompassIcon, HeartIcon, HouseIcon, IconContext, PaperPlaneRightIcon } from '@syntum/phosphor';
import SparkleIcon from '@syntum/phosphor/duotone/Sparkle';
import { HeartIcon as FilledHeartIcon, StarIcon } from '@syntum/phosphor/fill';
import PulseIcon, { ActivityIcon } from '@syntum/phosphor/icons/Pulse';
import RocketLaunchIcon from '@syntum/phosphor/icons/RocketLaunch';
import MapPinIcon from '@syntum/phosphor/regular/MapPin';
import { act, createRef } from 'react';
import type { ReactElement } from 'react';
import { Svg } from 'react-native-svg';
import { createRoot } from 'test-renderer';
import type { Root, TestInstance } from 'test-renderer';

import { App } from '@/App';

import type { PickerOptionProps, SolidBrush } from './types';

const require = createRequire(import.meta.url);

// Native view names that react-native-svg registers for Svg, Path and G.
const GROUP_TAG = 'RNSVGGroup';
const PATH_TAG = 'RNSVGPath';
const SVG_TAG = 'RNSVGSvgView';

// react-native-svg turns every fill into a brush: type 2 follows the SVG color, type 0 is a fixed ARGB color.
const currentColorBrush = { type: 2 };
// translate(256, 0) scale(-1, 1) as the [a, b, c, d, e, f] matrix react-native-svg hands to the native group.
const mirrorMatrix = [-1, 0, 0, 1, 256, 0];

let renderer: Root | undefined;

const solidBrush = (argb: number): SolidBrush => ({ type: 0, payload: argb });

const queryType = (root: TestInstance, tag: string): TestInstance[] => root.queryAll((node) => node.type === tag);

const mirrorGroups = (svg: TestInstance): TestInstance[] =>
  queryType(svg, GROUP_TAG).filter((group) => group.props.matrix !== undefined);

// Every opacity in the style that react-native-svg hands to its native view, the user's and its own override.
const viewOpacities = (svg: TestInstance): string[] => JSON.stringify(svg.props.style).match(/"opacity":[\d.]+/g) ?? [];

const render = (element: ReactElement): TestInstance => {
  const root = createRoot();
  renderer = root;
  act(() => {
    root.render(element);
  });

  return root.container;
};

afterEach(() => {
  if (renderer) {
    act(() => {
      renderer?.unmount();
    });
    renderer = undefined;
  }
});

test('CommonJS resolution maps the packed root, barrels and subpaths to dist/cjs', () => {
  for (const suffix of ['', '/icons/RocketLaunch', '/icons/Pulse', '/regular/MapPin', '/duotone/Sparkle', '/fill']) {
    expect(require.resolve(`@syntum/phosphor${suffix}`).replace(/\\/g, '/')).toContain('/dist/cjs/');
  }
});

test('the showcase mounts all six weights and reports a live SVG ref', () => {
  const app = render(<App />);
  const grid = queryType(app, SVG_TAG);

  expect(app.queryAll((node) => node.children.includes('SVG Ref: attached'))).not.toHaveLength(0);

  for (const name of ['House', 'Heart', 'Lightning', 'Shield check']) {
    const icons = grid.filter((svg) => String(svg.props.accessibilityLabel ?? '').startsWith(`${name} `));
    const paths = icons.map((svg) =>
      queryType(svg, PATH_TAG)
        .map((path) => String(path.props.d))
        .join(),
    );

    expect(icons).toHaveLength(6);
    expect(new Set(paths).size).toBe(6);
  }
});

test('the pulse opacity reaches the native view once, never the inner group, and toggles play state', () => {
  const app = render(<App />);
  const [heart, ...others] = queryType(app, SVG_TAG).filter((svg) =>
    JSON.stringify(svg.props.style).includes('"scale"'),
  );
  const groups = queryType(heart, GROUP_TAG);

  expect(others).toHaveLength(0);
  expect(viewOpacities(heart)).toEqual(['"opacity":0.55']);
  expect(groups).not.toHaveLength(0);

  // The native driver animates the view only, so an opacity on the inner group would stay at its first value.
  for (const group of groups) {
    expect(group.props.opacity).toBeUndefined();
  }

  const pauseButton = queryType(app, 'Pressable').find((node) => node.props.accessibilityLabel === 'Pause animation');
  expect(pauseButton).toBeDefined();

  act(() => {
    (pauseButton?.props as PickerOptionProps).onPress?.();
  });

  const playButton = queryType(app, 'Pressable').find((node) => node.props.accessibilityLabel === 'Play animation');
  expect(playButton).toBeDefined();
});

test('an opacity from a style is drawn once, on the native view and not on the inner group', () => {
  const root = render(
    <IconContext.Provider value={{ style: { opacity: 0.9 } }}>
      <HouseIcon />
      <HouseIcon style={{ opacity: 0.5 }} />
      <HouseIcon opacity={0.4} />
    </IconContext.Provider>,
  );
  const icons = queryType(root, SVG_TAG);
  const groups = icons.flatMap((svg) => queryType(svg, GROUP_TAG));

  // A local opacity prop replaces the provider's style, as it does on Web.
  expect(icons.map(viewOpacities)).toEqual([['"opacity":0.9'], ['"opacity":0.5'], ['"opacity":0.4']]);
  expect(groups).toHaveLength(3);

  for (const group of groups) {
    expect(group.props.opacity).toBeUndefined();
  }
});

test('each picker reports its selected option to native accessibility and, as aria-pressed, to the Web', () => {
  const app = render(<App />);
  const options = () =>
    queryType(app, 'Pressable')
      .map((node): PickerOptionProps => node.props)
      .filter((option) => option.accessibilityState !== undefined);
  const pressed = () =>
    options()
      .filter((option) => option['aria-pressed'])
      .map((option) => option.accessibilityLabel);

  expect(options()).toHaveLength(7);

  for (const option of options()) {
    expect(option['aria-pressed']).toBe(option.accessibilityState?.selected);
  }

  expect(pressed()).toEqual(['Ink', '32 pixels']);

  act(() => {
    options()
      .find((option) => option.accessibilityLabel === 'Teal')
      ?.onPress?.();
  });

  expect(pressed()).toEqual(['Teal', '32 pixels']);
});

test('alt labels a real SVG and the forwarded ref clears on unmount', () => {
  const ref = createRef<Svg>();
  const root = render(<HouseIcon ref={ref} alt='Home' />);
  const [svg] = queryType(root, SVG_TAG);
  const [path] = queryType(svg, PATH_TAG);

  expect(ref.current).toBeInstanceOf(Svg);
  expect(svg.props).toMatchObject({
    accessibilityLabel: 'Home',
    accessibilityRole: 'image',
    accessible: true,
    bbHeight: 24,
    bbWidth: 24,
    color: '#000',
    minX: 0,
    minY: 0,
    vbHeight: 256,
    vbWidth: 256,
  });
  expect(path.props.d).toMatch(/^M/);
  expect(path.props.fill).toEqual(currentColorBrush);

  act(() => {
    renderer?.render(<></>);
  });

  expect(ref.current).toBeNull();
});

test('default, fixed, barrel and alias imports render currentColor paths', () => {
  expect(ActivityIcon).toBe(PulseIcon);

  const root = render(
    <>
      <RocketLaunchIcon />
      <MapPinIcon />
      <StarIcon />
      <ActivityIcon />
    </>,
  );
  const icons = queryType(root, SVG_TAG);

  expect(icons).toHaveLength(4);

  for (const icon of icons) {
    const [path] = queryType(icon, PATH_TAG);
    expect(path.props.d).toMatch(/^M/);
    expect(path.props.fill).toEqual(currentColorBrush);
  }
});

test('an explicit fill recolors the primary paths', () => {
  const root = render(<HouseIcon fill='crimson' />);
  const [path] = queryType(root, PATH_TAG);

  expect(path.props.fill).toEqual(solidBrush(0xffdc143c));
});

test('fixed duotone colors only the secondary layer', () => {
  const root = render(<SparkleIcon color='#b45309' duotoneColor='#f59e0b' duotoneOpacity={0.45} />);
  const [svg] = queryType(root, SVG_TAG);
  const paths = queryType(svg, PATH_TAG);

  expect(svg.props.color).toBe('#b45309');
  expect(paths).toHaveLength(2);
  expect(paths[0].props.fill).toEqual(solidBrush(0xfff59e0b));
  expect(paths[0].props.opacity).toBe(0.45);
  expect(paths[1].props.fill).toEqual(currentColorBrush);
});

test('the SVG rotation and inner mirror transform coexist', () => {
  const style = { transform: [{ rotate: '-25deg' }] };
  const root = render(
    <>
      <PaperPlaneRightIcon />
      <PaperPlaneRightIcon mirrored style={style} />
    </>,
  );
  const [normal, mirrored] = queryType(root, SVG_TAG);
  const [mirror, ...extraMirrors] = mirrorGroups(mirrored);

  expect(mirrorGroups(normal)).toHaveLength(0);
  expect(JSON.stringify(mirrored.props.style)).toContain('-25deg');
  expect(extraMirrors).toHaveLength(0);
  expect(mirror.props.matrix).toEqual(mirrorMatrix);
  expect(queryType(mirror, PATH_TAG)[0].props.d).toEqual(queryType(normal, PATH_TAG)[0].props.d);
});

test('context propagates size and duotone styling while explicit props win', () => {
  const root = render(
    <IconContext.Provider
      value={{
        color: '#0f766e',
        duotoneColor: '#14b8a6',
        duotoneOpacity: 0.3,
        size: 32,
        weight: 'duotone',
      }}
    >
      <CompassIcon />
      <HeartIcon color='#be123c' weight='fill' />
      <FilledHeartIcon />
    </IconContext.Provider>,
  );
  const [inherited, override, fixed] = queryType(root, SVG_TAG);
  const inheritedPaths = queryType(inherited, PATH_TAG);

  expect(inherited.props).toMatchObject({ bbWidth: 32, bbHeight: 32, color: '#0f766e' });
  expect(inheritedPaths).toHaveLength(2);
  expect(inheritedPaths[0].props.fill).toEqual(solidBrush(0xff14b8a6));
  expect(inheritedPaths[0].props.opacity).toBe(0.3);
  expect(inheritedPaths[1].props.fill).toEqual(currentColorBrush);
  expect(override.props).toMatchObject({ bbWidth: 32, bbHeight: 32, color: '#be123c' });
  expect(queryType(override, PATH_TAG)[0].props.fill).toEqual(currentColorBrush);
  expect(queryType(override, PATH_TAG)[0].props.d).toBe(queryType(fixed, PATH_TAG)[0].props.d);
});

test('local style outranks provider size and a merged style array transforms the view once', () => {
  const root = render(
    <IconContext.Provider value={{ size: 32, style: { opacity: 0.9 } }}>
      <HouseIcon style={{ width: 48, height: 36 }} />
      <HouseIcon style={[{ margin: 2 }, { transform: [{ rotate: '180deg' }] }]} />
    </IconContext.Provider>,
  );
  const [sized, rotated] = queryType(root, SVG_TAG);

  expect(sized.props).toMatchObject({ bbWidth: 48, bbHeight: 36 });
  expect(rotated.props).toMatchObject({ bbWidth: 32, bbHeight: 32 });
  expect(JSON.stringify(rotated.props.style)).toContain('180deg');
  // react-native-svg repeats a transform it cannot find in a nested style array as a matrix on the inner group.
  expect(mirrorGroups(rotated)).toHaveLength(0);
});

test('style dimensions and ARIA props map to real RNSVGSvgView properties', () => {
  const root = render(
    <IconContext.Provider value={{ alt: 'Provider' }}>
      <HouseIcon style={{ width: 48, height: 36 }} />
      <HouseIcon alt='Hidden' aria-hidden />
      <HouseIcon aria-labelledby='caption' />
    </IconContext.Provider>,
  );
  const [sized, hidden, labelled] = queryType(root, SVG_TAG);

  expect(sized.props).toMatchObject({ bbWidth: 48, bbHeight: 36 });
  expect(hidden.props).toMatchObject({
    accessibilityElementsHidden: true,
    importantForAccessibility: 'no-hide-descendants',
  });
  expect(hidden.props.accessible).toBeUndefined();
  expect(hidden.props.accessibilityRole).toBeUndefined();
  expect(labelled.props.accessibilityLabelledBy).toBe('caption');
  expect(labelled.props.accessibilityLabel).toBeUndefined();
});
