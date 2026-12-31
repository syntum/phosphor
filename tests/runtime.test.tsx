import { afterAll, afterEach, beforeAll, describe, expect, it, mock } from 'bun:test';
import { readFileSync } from 'node:fs';
import { act, createContext, createElement, createRef, forwardRef } from 'react';
import type { Context, CSSProperties, PropsWithChildren, ReactElement, ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Svg } from 'react-native-svg';
import { createRoot } from 'test-renderer';
import type { Root, TestInstance } from 'test-renderer';

import { assetPath, readAsset } from '../scripts/catalog';
import { coreAssetsDir } from '../scripts/core/assets';
import { weights } from '../scripts/core/weights';
import { icons } from '../scripts/icons';
import { parseSvg } from '../scripts/svg';
import { createContextHook } from '../src/context/create';
import { IconContext } from '../src/context/icon-context';
import { resolveIconContext } from '../src/context/resolve';
import type { IconWeight, IconWeights } from '../src/core/types';
import type { IconProps } from '../src/native/types';
import * as Web from '../src/web/IconBase';
import type { IconProps as WebIconProps } from '../src/web/types';
import { useWebIcon } from '../src/web/use-web-icon';
import type { ActGlobal } from './types';

const actGlobal: ActGlobal = globalThis;

await mock.module('react-native-svg', () => {
  function host(name: string) {
    return forwardRef((props, ref) => createElement(name, { ...props, ref }));
  }

  return { Svg: host('Svg'), Path: host('Path'), G: host('G') };
});

const { Path } = await import('react-native-svg');
const { IconBase, createIcon, createSingleWeightIcon } = await import('../src/native/IconBase');

const house = icons.find((icon) => icon.name === 'house')!;
const weightsMap = Object.fromEntries(
  weights.map((weight) => [weight, parseSvg(readAsset(house, weight), assetPath(house, weight))]),
) as IconWeights;

const HouseIcon = createIcon('House', weightsMap);
const House = HouseIcon;
const Regular = createSingleWeightIcon(weightsMap.regular, 'regular', 'House');
const Duotone = createSingleWeightIcon(weightsMap.duotone, 'duotone', 'House');

const WebHouse = Web.createIcon('House', weightsMap);
const WebRegular = Web.createSingleWeightIcon(weightsMap.regular, 'regular', 'House');
const WebDuotone = Web.createSingleWeightIcon(weightsMap.duotone, 'duotone', 'House');

const previousActEnvironment = actGlobal.IS_REACT_ACT_ENVIRONMENT;
let tree: Root | undefined;
const NativeContext = IconContext as unknown as Context<IconProps>;

beforeAll(() => {
  actGlobal.IS_REACT_ACT_ENVIRONMENT = true;
});

afterEach(() => {
  if (tree) {
    act(() => tree?.unmount());
    tree = undefined;
  }
});

afterAll(() => {
  actGlobal.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
  mock.restore();
});

function findAllByTag(node: TestInstance, tag: string): TestInstance[] {
  return node.queryAll((item) => item.type === tag);
}

function findByTag(node: TestInstance, tag: string): TestInstance {
  const match = findAllByTag(node, tag)[0];

  if (!match) {
    throw new Error(`Expected <${tag}> in rendered tree`);
  }

  return match;
}

function mount(icon: ReactElement, host: 'svg' | 'Svg'): TestInstance {
  if (tree) {
    act(() => tree?.unmount());
  }

  const root = createRoot();
  tree = root;
  act(() => root.render(icon));

  return findByTag(root.container, host);
}

function render(icon: ReactElement, context?: IconProps) {
  return mount(context ? <NativeContext.Provider value={context}>{icon}</NativeContext.Provider> : icon, 'Svg');
}

function renderWeb(icon: ReactElement, context?: WebIconProps) {
  return mount(context ? <IconContext.Provider value={context}>{icon}</IconContext.Provider> : icon, 'svg');
}

function housePaths(platform: 'native' | 'web', weight: IconWeight, secondary?: string, opacity = 0.2) {
  const suffix = weight === 'regular' ? '' : `-${weight}`;
  const svg = readFileSync(`${coreAssetsDir}/${weight}/house${suffix}.svg`, 'utf8');

  const fill = platform === 'native' ? 'currentColor' : undefined;

  return Array.from(svg.matchAll(/<path d="([^"]+)"( opacity="[^"]+")?/g), ([, d, layer]) =>
    layer ? { d, fill: secondary ?? fill, opacity } : { d, fill },
  );
}

function paths(tag = 'Path'): Record<string, unknown>[] {
  return findAllByTag(tree!.container, tag).map((node) => {
    const { ref, ...props } = node.props as Record<string, unknown>;

    return props;
  });
}

it('reuses the frozen fallback without calling hooks on a provider shim', () => {
  const shim = {
    Provider: ({ children }: PropsWithChildren) => children,
  } as unknown as typeof IconContext;
  const readContext = createContextHook(shim);
  const empty = readContext();

  expect(readContext()).toBe(empty);
  expect(Object.isFrozen(empty)).toBe(true);
  expect(empty).toEqual({});
});

it('shares contexts only between modules using the same React factory', () => {
  const otherFactory: typeof createContext = (value) => createContext(value);
  const other = resolveIconContext(otherFactory);

  expect(resolveIconContext(createContext)).toBe(IconContext);
  expect(resolveIconContext(otherFactory)).toBe(other);
  expect(other).not.toBe(IconContext);
});

const decorativeProps = [{ alt: '' }, { title: '' }, { 'aria-label': '' }, { accessibilityLabel: '' }];
const providerLabels = {
  'aria-labelledby': 'parent',
  'aria-label': 'Context',
  accessibilityLabel: 'Provider',
  title: 'Inherited',
};

describe('native rendering', () => {
  it.each(['thin', 'light', 'regular', 'bold', 'fill', 'duotone'] as const)('matches the core %s paths', (weight) => {
    const svg = render(<HouseIcon weight={weight} />);
    expect(svg.props).toMatchObject({
      color: '#000',
      width: 24,
      height: 24,
      viewBox: '0 0 256 256',
    });
    expect(paths()).toEqual(housePaths('native', weight));
  });

  it('inherits provider values when local props are explicitly undefined', () => {
    const svg = render(
      <HouseIcon
        color={undefined}
        size={undefined}
        weight={undefined}
        mirrored={undefined}
        testID={undefined}
        className={undefined}
        accessible={undefined}
        aria-hidden={undefined}
        width={undefined}
        height={undefined}
        viewBox={undefined}
      />,
      {
        color: 'teal',
        size: 31,
        width: 42,
        weight: 'duotone',
        mirrored: true,
        testID: 'home',
        className: 'parent',
        accessible: false,
        'aria-hidden': true,
        viewBox: '10 0 32 32',
      },
    );

    expect(svg.props).toMatchObject({
      color: 'teal',
      width: 42,
      height: 31,
      testID: 'home',
      className: 'parent',
      accessible: false,
      'aria-hidden': true,
      viewBox: '10 0 32 32',
    });
    expect(findByTag(svg, 'G').props.transform).toBe('translate(52, 0) scale(-1, 1)');
    expect(paths()).toEqual(housePaths('native', 'duotone'));
  });

  it.each(decorativeProps)('suppresses inherited native labels with %o', (props) => {
    const svg = render(<House {...props} />, {
      ...providerLabels,
      accessibilityLabelledBy: 'parent',
      accessible: true,
      accessibilityRole: 'image',
      role: 'button',
    });

    for (const key of [
      'aria-label',
      'aria-labelledby',
      'accessibilityLabelledBy',
      'role',
      'accessibilityLabel',
      'accessible',
      'accessibilityRole',
    ]) {
      expect(svg.props).not.toHaveProperty(key);
    }
  });

  it('preserves local accessibility choices on a decorative icon', () => {
    const svg = render(
      <House
        alt=''
        accessible={false}
        role='button'
        accessibilityRole='button'
        aria-labelledby='local'
        accessibilityLabelledBy='local'
      />,
      { accessible: true, role: 'img', accessibilityRole: 'image' },
    );

    expect(svg.props).toMatchObject({
      accessible: false,
      role: 'button',
      accessibilityRole: 'button',
    });
    expect(svg.props).not.toHaveProperty('aria-labelledby');
    expect(svg.props).not.toHaveProperty('accessibilityLabelledBy');
  });

  it('removes inherited accessibility defaults for a decorative provider', () => {
    const svg = render(<House />, {
      alt: '',
      accessible: true,
      accessibilityRole: 'image',
    });

    expect(svg.props).not.toHaveProperty('accessible');
    expect(svg.props).not.toHaveProperty('accessibilityRole');
  });

  it('prefers local accessibilityRole to a provider role', () => {
    const svg = render(<House alt='Home' accessibilityRole='image' />, {
      role: 'button',
    });

    expect(svg.props).not.toHaveProperty('role');
    expect(svg.props.accessibilityRole).toBe('image');
  });

  it.each([{ 'aria-labelledby': 'local' }, { accessibilityLabelledBy: 'local' }])(
    'keeps an explicit label reference with a native label %o',
    (props) => {
      const svg = render(<House alt='Home' {...props} />);

      expect(svg.props).toMatchObject({ ...props, accessibilityLabel: 'Home' });
    },
  );

  it.each([false, null, '', undefined] as const)('inherits provider style with local %p', (local) => {
    const style = { margin: 4 };
    const svg = render(<HouseIcon style={local} />, { style });

    expect(svg.props.style).toBe(style);
  });

  it('falls back to regular paths for an unknown runtime weight', () => {
    render(<HouseIcon weight={'heavy' as IconWeight} />);

    expect(paths('Path')).toEqual(housePaths('native', 'regular'));
  });

  it('falls back to the regular map entry for an unknown runtime weight', () => {
    const nodes = new Map<IconWeight, ReactNode>([['regular', <Path d='M1,1' />]]);
    render(<IconBase weights={nodes} weight={'heavy' as IconWeight} />);

    expect(paths('Path')).toEqual([{ d: 'M1,1' }]);
  });

  it('inherits partial provider defaults and shares its color across both layers', () => {
    const style = { margin: 4 };
    const svg = render(<HouseIcon />, {
      color: 'red',
      size: '50%',
      weight: 'duotone',
      mirrored: true,
      style,
      testID: 'home',
    });
    expect(svg.props).toMatchObject({
      color: 'red',
      width: '50%',
      height: '50%',
      testID: 'home',
    });
    expect(svg.props.style).toBe(style);
    expect(findByTag(svg, 'G').props.transform).toBe('translate(256, 0) scale(-1, 1)');
    expect(paths()).toEqual(housePaths('native', 'duotone'));
  });

  it('honors context layer overrides on a fixed icon and groups custom children', () => {
    const svg = render(
      <Duotone weight='thin'>
        <Path d='M0,0' />
      </Duotone>,
      {
        color: 'red',
        weight: 'bold',
        duotoneColor: 'blue',
        duotoneOpacity: 0.7,
        mirrored: true,
      },
    );
    expect(svg.props.color).toBe('red');
    const group = findByTag(svg, 'G');
    expect(findAllByTag(group, 'Path')).toHaveLength(3);
    expect(paths()).toEqual([...housePaths('native', 'duotone', 'blue', 0.7), { d: 'M0,0' }]);
  });

  it('explicit props win, including false and zero, with style order preserved', () => {
    const first = { margin: 4 };
    const style = { transform: [{ rotate: '90deg' }] };
    const svg = render(
      <House
        size={18}
        color='pink'
        mirrored={false}
        weight='duotone'
        duotoneColor='gold'
        duotoneOpacity={0}
        testID='mine'
        style={style}
      />,
      {
        size: 99,
        color: 'green',
        mirrored: true,
        weight: 'fill',
        duotoneColor: 'lime',
        duotoneOpacity: 1,
        testID: 'other',
        style: first,
      },
    );
    expect(svg.props).toMatchObject({
      width: 18,
      height: 18,
      color: 'pink',
      testID: 'mine',
    });
    expect(svg.props.style).toEqual([first, style]);
    expect(findAllByTag(svg, 'G')).toHaveLength(0);
    expect(paths()).toEqual(housePaths('native', 'duotone', 'gold', 0));
  });

  it('resolves dimensions independently with local size ahead of context dimensions', () => {
    const svg = render(<House size={32} height={40} />, {
      width: 64,
      height: 80,
      size: 48,
    });
    expect(svg.props).toMatchObject({ width: 32, height: 40 });
  });

  it('resolves local style dimensions after local props and ahead of every provider dimension', () => {
    const style = { width: 48, height: 36 };

    expect(render(<House style={style} />, { size: 32 }).props).toMatchObject({ width: 48, height: 36 });
    expect(render(<House style={style} />, { width: 64, height: 64 }).props).toMatchObject({ width: 48, height: 36 });
    expect(render(<House style={{ width: 48 }} />, { size: 32 }).props).toMatchObject({ width: 48, height: 32 });
    expect(render(<House width={20} style={style} />, { size: 32 }).props).toMatchObject({ width: 20, height: 36 });
    expect(render(<House size={32} />, { style }).props).toMatchObject({ width: 32, height: 32 });
    expect(render(<House />, { size: 32, style }).props).toMatchObject({ width: 32, height: 32 });
  });

  it('inherits a provider style dimension that the local style leaves undefined', () => {
    const svg = render(<House style={{ width: undefined, height: 24 }} />, { style: { width: 40, height: 40 } });

    expect(svg.props).toMatchObject({ width: 40, height: 24 });
  });

  it('merges provider and local style arrays into one level so react-native-svg finds the transform', () => {
    const inherited = { padding: 2 };
    const local = { margin: 4 };
    const rotated = { transform: [{ rotate: '180deg' }] };

    expect(render(<House style={[local, rotated]} />, { style: inherited }).props.style).toEqual([
      inherited,
      local,
      rotated,
    ]);
    expect(render(<House style={local} />, { style: [inherited, rotated] }).props.style).toEqual([
      inherited,
      rotated,
      local,
    ]);
  });

  it('hands a style opacity to react-native-svg as its opacity prop, which is applied once', () => {
    const style = Object.freeze({ opacity: 0.5, margin: 4 });
    const svg = render(<House style={style} />);

    // react-native-svg gives every style key to its view and to its inner group, but the opacity prop to the view only.
    expect(svg.props.opacity).toBe(0.5);
    expect(svg.props.style).toStrictEqual({ margin: 4 });
    expect(style).toEqual({ opacity: 0.5, margin: 4 });
  });

  it('takes the opacity of the last style entry and leaves no opacity in any entry', () => {
    const svg = render(<House style={[{ opacity: 0.2 }, [{ margin: 4 }, { opacity: 0.6 }]]} />, {
      style: { opacity: 0.9, padding: 2 },
    });

    expect(svg.props.opacity).toBe(0.6);
    expect(svg.props.style).toStrictEqual([{ padding: 2 }, {}, [{ margin: 4 }, {}]]);
  });

  it.each([
    { localStyle: 0.1, localProp: 0.2, providerStyle: 0.3, providerProp: 0.4, drawn: 0.1 },
    { localStyle: 0.1, providerProp: 0.4, drawn: 0.1 },
    { localProp: 0.2, providerStyle: 0.3, providerProp: 0.4, drawn: 0.2 },
    { providerStyle: 0.3, providerProp: 0.4, drawn: 0.3 },
    { providerProp: 0.4, drawn: 0.4 },
    { localProp: 0.2, drawn: 0.2 },
    { localProp: 0, providerStyle: 0.3, providerProp: 0.4, drawn: 0 },
  ])(
    'draws the same opacity on native as on Web for %o',
    ({ localStyle, localProp, providerStyle, providerProp, drawn }) => {
      const sources = (opacity?: number, styleOpacity?: number) => ({
        ...(opacity !== undefined && { opacity }),
        ...(styleOpacity !== undefined && { style: { opacity: styleOpacity } }),
      });
      const local = sources(localProp, localStyle);
      const provider = sources(providerProp, providerStyle);
      const native = render(<House {...local} />, provider).props;

      expect(native.opacity).toBe(drawn);
      expect(JSON.stringify(native.style ?? null)).not.toContain('opacity');

      const web = renderWeb(<WebHouse {...local} />, provider).props;

      // A browser lets the style win over the attribute, so that is the value it draws when both are present.
      expect((web.style as CSSProperties | undefined)?.opacity ?? web.opacity).toBe(drawn);
    },
  );

  it('lets an undefined local style opacity clear the provider style opacity on both renderers', () => {
    const local = { style: { opacity: undefined } };
    const provider = { opacity: 0.4, style: { opacity: 0.5 } };
    const native = render(<House {...local} />, provider).props;

    expect(native.opacity).toBe(0.4);
    // No entry may keep the key: on an update React Native restores an earlier value over a later undefined one.
    expect(native.style).toStrictEqual([{}, {}]);
    expect(render(<House {...local} />, { style: { opacity: 0.5 } }).props.opacity).toBeUndefined();

    const list = [{ margin: 4 }, { padding: 2 }];

    expect(render(<House style={list} />).props.style).toBe(list);

    const web = renderWeb(<WebHouse {...local} />, provider).props;

    expect((web.style as CSSProperties | undefined)?.opacity ?? web.opacity).toBe(0.4);
  });

  it('uses context dimensions and mirrors around the inherited view box center', () => {
    const svg = render(<House mirrored />, {
      width: 28,
      size: 12,
      viewBox: '-5,0,30,24',
    });
    expect(svg.props).toMatchObject({
      width: 28,
      height: 12,
      viewBox: '-5,0,30,24',
    });
    expect(findByTag(svg, 'G').props.transform).toBe('translate(20, 0) scale(-1, 1)');
  });

  it.each([
    ['10 0 32 20', 52],
    ['0 0 8', 256],
    ['0 0 NaN 8', 256],
  ] as const)('mirrors the local viewBox %s', (viewBox, flipX) => {
    const svg = render(<House mirrored viewBox={viewBox} />, {
      viewBox: '0 0 8 8',
    });
    expect(svg.props.viewBox).toBe(viewBox);
    expect(findByTag(svg, 'G').props.transform).toBe(`translate(${flipX}, 0) scale(-1, 1)`);
  });

  it('mirrors without modifying caller transforms', () => {
    const style = Object.freeze({ transform: [{ rotate: '90deg' }] });
    const svg = render(<Regular mirrored style={style} />, {
      weight: 'duotone',
    });
    expect(svg.props.style).toBe(style);
    expect(findByTag(svg, 'G').props.transform).toBe('translate(256, 0) scale(-1, 1)');
    expect(paths()).toEqual(housePaths('native', 'regular'));
  });

  it('does not inject identifiers or accessibility defaults', () => {
    const svg = render(<House />);

    for (const key of ['testID', 'className', 'accessible', 'accessibilityLabel', 'accessibilityRole']) {
      expect(svg.props).not.toHaveProperty(key);
    }

    expect(findAllByTag(svg, 'G')).toHaveLength(0);
  });

  it.each([
    { alt: 'Home' },
    { title: 'Home' },
    { alt: 'Home', title: 'Ignored' },
    { accessibilityLabel: 'Home', alt: 'Ignored' },
    { 'aria-label': 'Home', accessibilityLabel: 'Ignored' },
  ])('maps native labels %o', (props) => {
    const svg = render(<House {...props} />, {
      'aria-label': 'Context',
      'aria-labelledby': 'parent',
      accessibilityLabelledBy: 'parent',
      accessibilityLabel: 'Context',
    });
    expect(svg.props).not.toHaveProperty('aria-labelledby');
    expect(svg.props).not.toHaveProperty('accessibilityLabelledBy');
    expect(svg.props['aria-label']).toBe('Home');
    expect(svg.props).toMatchObject({
      accessibilityLabel: 'Home',
      accessible: true,
      accessibilityRole: 'image',
    });
    // The native renderer never creates a title element, so the leak to guard against is the prop reaching Svg.
    expect(svg.props).not.toHaveProperty('title');
  });

  it('prefers a local native label reference over provider labels and cross-spelled references', () => {
    const ariaSvg = render(<House aria-labelledby='caption' />, {
      alt: 'Context',
      'aria-label': 'Context',
      accessibilityLabel: 'Context',
      accessibilityLabelledBy: 'parent',
    });

    expect(ariaSvg.props['aria-labelledby']).toBe('caption');
    expect(ariaSvg.props.accessibilityLabelledBy).toBe('caption');
    expect(ariaSvg.props).not.toHaveProperty('accessibilityLabel');
    expect(ariaSvg.props).not.toHaveProperty('aria-label');

    const nativeSvg = render(<House accessibilityLabelledBy='local' />, {
      'aria-labelledby': 'parent',
    });

    expect(nativeSvg.props.accessibilityLabelledBy).toBe('local');
    expect(nativeSvg.props).not.toHaveProperty('aria-labelledby');
  });

  it('clears inherited native accessibilityRole when local role is set and protects forwarded refs', () => {
    const providerRef = createRef<Svg>();
    const localRef = createRef<Svg>();
    const svg = render(<House ref={localRef} alt='Home' role='button' />, {
      accessibilityRole: 'image',
      color: 'red',
      ref: providerRef,
    } as unknown as IconProps);

    expect(svg.props.role).toBe('button');
    expect(svg.props).not.toHaveProperty('accessibilityRole');
    expect(localRef.current).not.toBeNull();
    expect(providerRef.current).toBeNull();
  });

  it.each([
    { accessible: false },
    { 'aria-hidden': true },
    { accessibilityElementsHidden: true },
    { importantForAccessibility: 'no' },
    { importantForAccessibility: 'no-hide-descendants' },
  ] as const)('keeps labeled icons hidden with %o', (flags) => {
    const svg = render(<House alt='Home' {...flags} />);
    expect(svg.props).toMatchObject(flags);
    expect(svg.props.accessible).not.toBe(true);
    expect(svg.props.accessibilityRole).toBeUndefined();
  });

  it('preserves an explicit role and resolves provider labels in order', () => {
    const svg = render(<House role='button' />, {
      'aria-label': 'Home',
      accessibilityLabel: 'Ignored',
    });
    expect(svg.props).toMatchObject({
      role: 'button',
      accessibilityLabel: 'Home',
    });
    expect(svg.props).not.toHaveProperty('accessibilityRole');
  });

  it('passes NativeWind and ARIA attributes through while filtering icon props and xmlns', () => {
    const input = {
      xmlns: 'svg',
      alt: 'Home',
      title: 'Test',
      weight: 'duotone',
      mirrored: true,
      duotoneColor: 'red',
      duotoneOpacity: 0.3,
      size: 32,
    } as const;
    const svg = render(
      <House {...input} className='foo' aria-labelledby='id' accessibilityLabel='Prop' accessible={false} />,
      { ...input, accessibilityLabel: 'Context', accessibilityRole: 'button' },
    );

    for (const key of Object.keys(input)) {
      expect(svg.props).not.toHaveProperty(key);
    }

    expect(svg.props).toMatchObject({
      className: 'foo',
      'aria-labelledby': 'id',
      accessibilityLabel: 'Prop',
      accessible: false,
      accessibilityRole: 'button',
    });
  });

  it('local alt overrides context accessibilityLabel and preserves accessible=false', () => {
    const svg = render(<House alt='Prop' />, {
      accessibilityLabel: 'Context',
      accessible: false,
    });
    expect(svg.props).toMatchObject({
      accessibilityLabel: 'Prop',
      accessible: false,
    });
  });

  it.each([HouseIcon, Regular])('forwards the SVG ref for component %#', (Component) => {
    const ref = createRef<Svg>();
    const svg = render(<Component ref={ref} />);
    expect(Object.is(ref.current, svg)).toBe(true);
  });

  it('forwards the native IconBase ref', () => {
    const ref = createRef<Svg>();
    const svg = render(<IconBase weights={weightsMap} ref={ref} />);
    expect(Object.is(ref.current, svg)).toBe(true);
  });

  it('supports legacy node maps and context children', () => {
    const nodes = new Map<IconWeight, ReactNode>([['bold', <Path d='M1,1' fill='currentColor' />]]);
    const svg = render(<IconBase weights={nodes} />, {
      weight: 'bold',
      color: 'purple',
      children: <Path d='M2,2' />,
    });
    expect(svg.props.color).toBe('purple');
    expect(paths()).toEqual([{ d: 'M1,1', fill: 'currentColor' }, { d: 'M2,2' }]);
  });

  it.each([undefined, { color: 'purple' }])('uses custom tuple opacity with context %o', (context) => {
    const Custom = createSingleWeightIcon([['M1,1', 0.6], 'M2,2'], 'duotone', 'Dot');
    expect(Custom.displayName).toBe('DotDuotoneIcon');
    expect(createIcon('Dot', weightsMap).displayName).toBe('DotIcon');
    expect(HouseIcon.displayName).toBe('HouseIcon');
    const svg = render(<Custom color='cyan' />, context);
    expect(svg.props.color).toBe('cyan');
    expect(paths()).toEqual([
      { d: 'M1,1', fill: 'currentColor', opacity: 0.6 },
      { d: 'M2,2', fill: 'currentColor' },
    ]);
  });
});

describe('web rendering', () => {
  it('inherits provider values when local props are explicitly undefined', () => {
    const svg = renderWeb(
      <WebHouse
        color={undefined}
        size={undefined}
        weight={undefined}
        mirrored={undefined}
        title={undefined}
        viewBox={undefined}
        duotoneColor={undefined}
        duotoneOpacity={undefined}
        children={undefined}
        fill={undefined}
        width={undefined}
        height={undefined}
        className={undefined}
      />,
      {
        size: 31,
        color: 'teal',
        weight: 'duotone',
        mirrored: true,
        viewBox: '10 0 32 32',
        title: 'Home',
        children: <circle r={3} />,
        duotoneColor: 'gold',
        duotoneOpacity: 0,
        className: 'parent',
      },
    );
    expect(svg.props).toMatchObject({
      width: 31,
      height: 31,
      color: 'teal',
      viewBox: '10 0 32 32',
      className: 'parent',
    });
    expect(findByTag(svg, 'title').children).toEqual(['Home']);
    const group = findByTag(svg, 'g');
    expect(group.props.transform).toBe('translate(52, 0) scale(-1, 1)');
    expect(findByTag(group, 'circle').props.r).toBe(3);
    expect(paths('path')).toEqual(housePaths('web', 'duotone', 'gold', 0));
  });

  it.each([false, null, '', undefined])('inherits provider style with local %p', (local) => {
    const style = { opacity: 0.4 };
    const svg = renderWeb(<WebHouse style={local as unknown as WebIconProps['style']} />, { style });

    expect(svg.props.style).toBe(style);
  });

  it.each(['heavy', 'toString', 'constructor', '__proto__'])('falls back to regular paths for %s', (weight) => {
    renderWeb(<WebHouse weight={weight as IconWeight} />);

    expect(paths('path')).toEqual(housePaths('web', 'regular'));
  });

  it('treats a non-callable get property as a record entry', () => {
    const record = { ...weightsMap, get: 'metadata' };
    renderWeb(<Web.IconBase weights={record} weight='bold' />);

    expect(paths('path')).toEqual(housePaths('web', 'bold'));
  });

  it('falls back to the regular map entry for an unknown runtime weight', () => {
    const nodes = new Map<IconWeight, ReactNode>([['regular', <path d='M1,1' />]]);
    renderWeb(<Web.IconBase weights={nodes} weight={'heavy' as IconWeight} />);

    expect(paths('path')).toEqual([{ d: 'M1,1' }]);
  });

  it.each(decorativeProps)('suppresses inherited web labels with %o', (props) => {
    const svg = renderWeb(<WebHouse {...props} />, providerLabels);

    expect(svg.props['aria-hidden']).toBe('true');
    expect(svg.props).not.toHaveProperty('aria-label');
    expect(svg.props).not.toHaveProperty('aria-labelledby');
    expect(svg.props.role).toBeUndefined();
    expect(findAllByTag(svg, 'title')).toHaveLength(0);
  });

  it('prefers a local title to the provider aria-label', () => {
    const svg = renderWeb(<WebHouse title='Home' />, providerLabels);

    expect(svg.props).not.toHaveProperty('aria-label');
    expect(svg.props.role).toBe('img');
    expect(findByTag(svg, 'title').children).toEqual(['Home']);
    expect(svg.props).not.toHaveProperty('aria-labelledby');
  });

  it('prefers a local alt to provider title and label reference', () => {
    const svg = renderWeb(<WebHouse alt='Home' />, providerLabels);

    expect(svg.props['aria-label']).toBe('Home');
    expect(svg.props).not.toHaveProperty('aria-labelledby');
    expect(findAllByTag(svg, 'title')).toHaveLength(0);
    expect(svg.props.role).toBe('img');
  });

  it('prefers a local label reference to provider labels and titles', () => {
    const svg = renderWeb(<WebHouse aria-labelledby='caption' />, providerLabels);

    expect(svg.props['aria-labelledby']).toBe('caption');
    expect(svg.props).not.toHaveProperty('aria-label');
    expect(findAllByTag(svg, 'title')).toHaveLength(0);
    expect(svg.props.role).toBe('img');
  });

  it('ignores an empty label reference and clears the provider reference', () => {
    const svg = renderWeb(<WebHouse aria-labelledby='' />, {
      'aria-labelledby': 'parent',
    });

    expect(svg.props).not.toHaveProperty('aria-labelledby');
    expect(svg.props['aria-hidden']).toBe('true');
    expect(svg.props.role).toBeUndefined();
  });

  it('keeps a local label reference alongside alt', () => {
    const svg = renderWeb(<WebHouse alt='Home' aria-labelledby='caption' />, providerLabels);

    expect(svg.props).toMatchObject({ 'aria-labelledby': 'caption', 'aria-label': 'Home' });
    expect(findAllByTag(svg, 'title')).toHaveLength(0);
  });

  it.each([
    ['imagebutton', 'button'],
    ['header', 'heading'],
    ['adjustable', undefined],
    ['keyboardkey', undefined],
    ['summary', undefined],
    ['text', undefined],
  ] as const)('maps native role %s to a valid web role', (role, expected) => {
    const svg = renderWeb(<WebHouse accessibilityRole={role} />);

    expect(svg.props.role).toBe(expected);
    expect(svg.props).not.toHaveProperty('accessibilityRole');
  });

  it('lets an explicit local accessible value override the provider', () => {
    const svg = renderWeb(<WebHouse accessible alt='Home' />, {
      accessible: false,
    });

    expect(svg.props.role).toBe('img');
    expect(svg.props['aria-hidden']).toBeUndefined();
  });

  it('preserves explicit visibility when suppressing a provider label', () => {
    const svg = renderWeb(<WebHouse alt='' aria-hidden={false} />, providerLabels);

    expect(svg.props['aria-hidden']).toBe(false);
    expect(svg.props).not.toHaveProperty('aria-label');
    expect(svg.props.role).toBeUndefined();
  });

  it('inherits accessible=false from the provider', () => {
    const svg = renderWeb(<WebHouse alt='Home' />, { accessible: false });

    expect(svg.props['aria-hidden']).toBe('true');
    expect(svg.props.role).toBeUndefined();
  });

  it('converts native translation tuples and matrices to CSS functions', () => {
    const style = {
      transform: [
        { translate: [10, 20] },
        { translate: ['10%', 0] },
        { matrix: [1, 0, 0, 1, 10, 20] },
        { matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 10, 20, 0, 1] },
      ],
    };
    const svg = renderWeb(<WebHouse style={style as unknown as WebIconProps['style']} />);

    expect((svg.props.style as CSSProperties).transform).toBe(
      'translate(10px, 20px) translate(10%, 0px) matrix(1, 0, 0, 1, 10, 20) matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 10, 20, 0, 1)',
    );
  });

  it('prefers local native aliases over provider DOM props', () => {
    const onPress = mock();
    const svg = renderWeb(<WebHouse testID='local' onPress={onPress} accessibilityRole='image' />, {
      'data-testid': 'parent',
      onClick: mock(),
      role: 'button',
    });
    expect(svg.props).toMatchObject({
      'data-testid': 'local',
      onClick: onPress,
      role: 'img',
    });
    expect(svg.props['aria-hidden']).toBeUndefined();
  });

  it('prefers explicit DOM props to aliases at the same level', () => {
    const onClick = mock();
    const svg = renderWeb(
      <WebHouse
        data-testid='dom'
        testID='native'
        role='link'
        accessibilityRole='button'
        onClick={onClick}
        onPress={mock()}
      />,
    );
    expect(svg.props).toMatchObject({
      'data-testid': 'dom',
      onClick,
      role: 'link',
    });
  });

  it('inherits native roles and fill for both layers', () => {
    const svg = renderWeb(<WebDuotone fill={undefined} />, {
      accessibilityRole: 'button',
      fill: 'tomato',
    });
    expect(svg.props).toMatchObject({ role: 'button', fill: 'tomato' });
    expect(paths('path').map((item) => item.fill)).toEqual([undefined, undefined]);
  });

  it('applies local fill to primary paths and keeps the secondary override', () => {
    const svg = renderWeb(<WebDuotone fill='purple' duotoneColor='cyan' />, {
      fill: 'red',
    });
    expect(svg.props.fill).toBe('purple');
    expect(paths('path').map((item) => item.fill)).toEqual(['cyan', undefined]);
  });

  it('leaves both paths free to inherit CSS fill from the SVG', () => {
    const svg = renderWeb(<WebDuotone className='fill-red' style={{ fill: 'red' }} />);

    expect(svg.props).toMatchObject({
      fill: 'currentColor',
      className: 'fill-red',
      style: { fill: 'red' },
    });
    expect(paths('path').map((item) => item.fill)).toEqual([undefined, undefined]);
  });

  it.each(['local', 'context'])('strips %s raw HTML before rendering SVG children', (source) => {
    const props = {
      alt: 'Home',
      dangerouslySetInnerHTML: { __html: '<circle />' },
    };
    const svg = source === 'local' ? renderWeb(<WebHouse {...props} />) : renderWeb(<WebHouse />, props);

    expect(svg.props).not.toHaveProperty('dangerouslySetInnerHTML');
    expect(findAllByTag(svg, 'path')).toHaveLength(1);
  });

  it('keeps local size and color ahead of provider CSS without mutating it', () => {
    const style = Object.freeze({
      width: 48,
      height: 42,
      color: 'red',
      opacity: 0.3,
    });
    const svg = renderWeb(<WebHouse size={16} color='blue' />, { style });

    expect(svg.props).toMatchObject({ width: 16, height: 16, color: 'blue' });
    expect(svg.props.style).toEqual({ opacity: 0.3 });
  });

  it.each(['width', 'height'] as const)('removes only the overridden %s and fill from provider CSS', (key) => {
    const style = { width: 48, height: 48, fill: 'red' };
    const svg = renderWeb(<WebHouse {...{ [key]: 16 }} fill='blue' />, {
      style,
    });

    expect(svg.props[key]).toBe(16);
    expect(svg.props.fill).toBe('blue');
    expect(svg.props.style).toEqual(key === 'width' ? { height: 48 } : { width: 48 });
  });

  it('preserves local CSS overrides alongside explicit attributes', () => {
    const style = { width: 28, height: 32, color: 'green', fill: 'gold' };
    const svg = renderWeb(<WebHouse size={16} color='red' fill='blue' style={style} />, {
      style: {
        width: 48,
        height: 42,
        color: 'black',
        fill: 'black',
        opacity: 0.4,
      },
    });

    expect(svg.props.style).toEqual({ ...style, opacity: 0.4 });
  });

  it.each(['local', 'context'])('preserves a single %s CSS style by reference', (source) => {
    const style = Object.freeze({ transform: 'scale(2)' });
    const svg = source === 'local' ? renderWeb(<WebHouse style={style} />) : renderWeb(<WebHouse />, { style });
    expect(svg.props.style).toBe(style);
  });

  it('skips empty and non-object entries in Animated transforms', () => {
    const style = {
      transform: [null, {}, 3, 'rotate', { scale: 2 }, undefined, { translateY: 4 }],
    };
    const svg = renderWeb(<WebHouse style={style as unknown as CSSProperties} />);
    expect((svg.props.style as CSSProperties).transform).toBe('scale(2) translateY(4px)');
  });

  it.each(['thin', 'light', 'regular', 'bold', 'fill', 'duotone'] as const)(
    'matches the core %s paths with decorative defaults',
    (weight) => {
      const svg = renderWeb(<WebHouse weight={weight} />);
      expect(svg.props).toMatchObject({
        xmlns: 'http://www.w3.org/2000/svg',
        width: '1em',
        height: '1em',
        viewBox: '0 0 256 256',
        fill: 'currentColor',
        'aria-hidden': 'true',
      });
      expect(svg.props.color).toBeUndefined();
      expect(svg.props.role).toBeUndefined();
      expect(paths('path')).toEqual(housePaths('web', weight));
    },
  );

  it('renders a local title before the paths and respects local dimensions', () => {
    const svg = renderWeb(<WebHouse title='Home' size={20} height={22} color='red' />, {
      title: 'Context',
      color: 'blue',
      width: 60,
      size: 48,
    });
    expect(svg.props).toMatchObject({
      role: 'img',
      color: 'red',
      width: 20,
      height: 22,
    });
    expect(svg.props['aria-hidden']).toBeUndefined();
    expect(findByTag(svg, 'title').children).toEqual(['Home']);
    expect(svg.children[0]).toBe(findByTag(svg, 'title'));
    expect(WebHouse.displayName).toBe('HouseIcon');
    expect(WebRegular.displayName).toBe('HouseRegularIcon');
  });

  it.each([
    { alt: 'Home' },
    { accessibilityLabel: 'Home', alt: 'Other' },
    { 'aria-label': 'Home', accessibilityLabel: 'Other', alt: 'Other' },
  ])('prefers local labels %o over context', (props) => {
    const svg = renderWeb(<WebHouse {...props} />, {
      'aria-label': 'Parent',
      accessibilityLabel: 'Parent',
      alt: 'Parent',
    });
    expect(svg.props).toMatchObject({ 'aria-label': 'Home', role: 'img' });
    expect(svg.props).not.toHaveProperty('alt');
  });

  it.each([
    { accessible: false },
    { 'aria-hidden': true },
    { 'aria-hidden': 'true' },
    { accessibilityElementsHidden: true },
    { importantForAccessibility: 'no' },
    { importantForAccessibility: 'no-hide-descendants' },
  ] as const)('does not add an image role for hidden labels %o', (props) => {
    const svg = renderWeb(<WebHouse {...props} alt='Home' />);
    expect(String(svg.props['aria-hidden'])).toBe('true');
    expect(svg.props.role).toBeUndefined();
  });

  it('preserves explicit visibility and roles', () => {
    expect(renderWeb(<WebHouse aria-hidden={false} />).props['aria-hidden']).toBe(false);
    expect(renderWeb(<WebHouse aria-hidden={false} role='button' />).props).toMatchObject({
      'aria-hidden': false,
      role: 'button',
    });
  });

  it('preserves an explicit role with an inherited title', () => {
    const svg = renderWeb(<WebHouse role='button' />, { title: 'Context' });
    expect(svg.props.role).toBe('button');
    expect(findByTag(svg, 'title').children).toEqual(['Context']);
  });

  it('recognizes external labels', () => {
    const svg = renderWeb(<WebHouse aria-labelledby='caption' />);
    expect(svg.props.role).toBe('img');
    expect(svg.props['aria-hidden']).toBeUndefined();
  });

  it('mirrors fixed duotone layers and children around the view box center', () => {
    const svg = renderWeb(
      <WebDuotone weight='thin' mirrored duotoneColor='gold' duotoneOpacity={0}>
        <circle r={4} />
      </WebDuotone>,
      { viewBox: '-5,0,30,24', duotoneOpacity: 0.7, duotoneColor: 'red' },
    );
    const group = findByTag(svg, 'g');
    expect(group.props.transform).toBe('translate(20, 0) scale(-1, 1)');
    expect(findByTag(group, 'circle').props.r).toBe(4);
    expect(paths('path')).toEqual(housePaths('web', 'duotone', 'gold', 0));
  });

  it('normalizes nested Animated styles and strips native-only properties', () => {
    const onPress = mock();
    const native = {
      testID: 'home',
      accessible: true,
      accessibilityLabel: 'Home',
      accessibilityRole: 'image',
      accessibilityHint: 'Open',
      accessibilityState: { disabled: false },
      accessibilityValue: { text: 'Home' },
      accessibilityElementsHidden: false,
      importantForAccessibility: 'auto',
      onPress,
      style: [
        [{ opacity: 0.3 }, null],
        false,
        Object.freeze({
          transform: [{ rotate: '-25deg' }, { scale: 1.2 }, { translateX: 4 }],
        }),
      ],
    };
    const svg = renderWeb(<WebHouse {...(native as unknown as WebIconProps)} />, {
      testID: 'parent',
      onPress: mock(),
      style: { opacity: 1, display: 'block' },
    });
    expect(svg.props).toMatchObject({
      'data-testid': 'home',
      'aria-label': 'Home',
      role: 'img',
      onClick: onPress,
      style: {
        display: 'block',
        opacity: 0.3,
        transform: 'rotate(-25deg) scale(1.2) translateX(4px)',
      },
    });
    (svg.props.onClick as () => void)();
    expect(onPress).toHaveBeenCalledOnce();

    for (const key of Object.keys(native)) {
      if (key !== 'style') {
        expect(svg.props).not.toHaveProperty(key);
      }
    }
  });

  it('accepts nested context styles and converts only length units', () => {
    const onPress = mock();
    const context = {
      testID: 'parent',
      onPress,
      style: [
        [{ opacity: 0.5 }],
        {
          transform: [{ perspective: 400 }, { translateY: '20%' }, { scale: 2 }],
        },
      ],
    };
    const svg = renderWeb(<WebHouse style={{ display: 'block' }} />, context as unknown as WebIconProps);
    expect(svg.props).toMatchObject({
      onClick: onPress,
      'data-testid': 'parent',
      style: {
        display: 'block',
        opacity: 0.5,
        transform: 'perspective(400px) translateY(20%) scale(2)',
      },
    });
  });

  it('keeps explicit DOM handlers and test IDs', () => {
    const onClick = mock();
    const svg = renderWeb(<WebHouse data-testid='dom' onClick={onClick} />, {
      onPress: mock(),
      testID: 'context',
      accessibilityLabel: 'Home',
    });
    expect(svg.props).toMatchObject({
      'data-testid': 'dom',
      onClick,
      'aria-label': 'Home',
    });
  });

  it.each([WebHouse, WebRegular])('forwards the web ref for component %#', (Component) => {
    const ref = createRef<SVGSVGElement>();
    const svg = renderWeb(<Component ref={ref} />);
    expect(Object.is(ref.current, svg)).toBe(true);
  });

  it('forwards the web IconBase ref', () => {
    const ref = createRef<SVGSVGElement>();
    const svg = renderWeb(<Web.IconBase weights={weightsMap} ref={ref} />);
    expect(Object.is(ref.current, svg)).toBe(true);
  });

  it('supports legacy maps with inherited weights', () => {
    const weights = new Map<IconWeight, ReactNode>([['bold', <circle r={3} />]]);
    const svg = renderWeb(<Web.IconBase weights={weights} />, {
      weight: 'bold',
    });
    expect(findByTag(svg, 'circle').props.r).toBe(3);
  });

  it('does not restore stripped provider CSS when local props override every style key', () => {
    const svg = renderWeb(<WebHouse size={16} color='blue' />, {
      style: { width: 48, height: 48, color: 'red' },
    });

    expect(svg.props.style).toBeUndefined();
    expect(svg.props).toMatchObject({ width: 16, height: 16, color: 'blue' });
  });

  it('maps extended native roles and prevents unmapped local roles from inheriting provider roles', () => {
    expect(renderWeb(<WebHouse accessibilityRole='togglebutton' alt='Mute' />).props.role).toBe('button');
    expect(renderWeb(<WebHouse accessibilityRole='tabbar' alt='Tabs' />).props.role).toBe('tablist');
    expect(renderWeb(<WebHouse accessibilityRole='' alt='Home' />).props.role).toBe('img');

    const unmapped = renderWeb(<WebHouse accessibilityRole='text' alt='Home' />, {
      accessibilityRole: 'button',
    });

    expect(unmapped.props.role).toBe('img');
  });

  it('clears inherited web roles under a decorative provider and handles undefined provider values', () => {
    const decorative = renderWeb(<WebHouse />, { alt: '', role: 'img' });

    expect(decorative.props['aria-hidden']).toBe('true');
    expect(decorative.props.role).toBeUndefined();

    const undefSvg = mount(
      <IconContext.Provider value={undefined as unknown as WebIconProps}>
        <WebHouse size={18} />
      </IconContext.Provider>,
      'svg',
    );

    expect(undefSvg.props.width).toBe(18);
  });

  it('does not trigger non-enumerable React 18 ref getters and works without Object.hasOwn', () => {
    const refGetter = mock(() => null);
    const propsWithGetter: WebIconProps = {
      size: 22,
      weight: 'bold',
      accessibilityRole: 'image',
      alt: 'Home',
    };
    Object.defineProperty(propsWithGetter, 'ref', {
      get: refGetter,
      configurable: true,
    });

    function DirectPropsProbe() {
      const resolved = useWebIcon(propsWithGetter);

      return <svg {...resolved.svgProps} />;
    }

    const objectCtor = Object as unknown as Record<string, unknown>;
    const originalHasOwn = objectCtor.hasOwn;

    try {
      objectCtor.hasOwn = undefined;
      renderWeb(<DirectPropsProbe />);
      const svg = renderWeb(<WebHouse weight='bold' accessibilityRole='image' alt='Home' />);

      expect(refGetter).not.toHaveBeenCalled();
      expect(svg.props.role).toBe('img');
      expect(paths('path')).toEqual(housePaths('web', 'bold'));
    } finally {
      objectCtor.hasOwn = originalHasOwn;
    }
  });

  it('renders cleanly through react-dom/server with falsy provider styles and accessibilityLabelledBy', () => {
    const html = renderToStaticMarkup(
      <IconContext.Provider value={{ style: false as unknown as CSSProperties, alt: 'Provider name' }}>
        <WebHouse accessibilityLabelledBy='caption' />
      </IconContext.Provider>,
    );

    expect(html).toContain('aria-labelledby="caption"');
    expect(html).toContain('role="img"');
    expect(html).not.toContain('aria-hidden');
    expect(html).not.toContain('accessibilityLabelledBy');
    expect(html).not.toContain('Provider name');
    expect(html).not.toContain('style=');

    const arrayLabelHtml = renderToStaticMarkup(<WebHouse accessibilityLabelledBy={['heading', 'caption']} />);
    expect(arrayLabelHtml).toContain('aria-labelledby="heading caption"');
    expect(arrayLabelHtml).toContain('role="img"');

    const clearedStyleSvg = renderWeb(
      <WebHouse style={[{ display: 'none', opacity: 0.5 }, { display: undefined }] as unknown as CSSProperties} />,
      { style: { display: 'none' } },
    );
    expect(clearedStyleSvg.props.style).toEqual({ opacity: 0.5 });

    const suppressedLabelRef = renderWeb(<WebHouse accessibilityLabelledBy='' />, {
      'aria-labelledby': 'parent',
    });
    expect(suppressedLabelRef.props['aria-labelledby']).toBeUndefined();
    expect(suppressedLabelRef.props['aria-hidden']).toBe('true');

    const decorative = renderWeb(<WebHouse alt='' aria-labelledby='local' />);
    expect(decorative.props['aria-hidden']).toBe('true');
    expect(decorative.props['aria-labelledby']).toBeUndefined();
  });

  it('converts 9-element RN 2D matrices, array transformOrigin, and guards __proto__, visibility, children=null, and xmlns=undefined', () => {
    const untrustedStyle = JSON.parse('{"__proto__": {"transform": [{"scale": 9}]}}') as CSSProperties;
    const protoGuarded = renderWeb(<WebHouse style={untrustedStyle} />, { style: { opacity: 0.8 } });
    expect(protoGuarded.props.style).toEqual({ opacity: 0.8 });

    const matrixAndOrigin = renderWeb(
      <WebHouse
        opacity={1}
        style={
          {
            transform: [
              { matrix: [1, 0, 0, 0, 1, 0, 10, 20, 1] },
              { matrix: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
              { rotate: '45deg' },
            ],
            transformOrigin: [10, '50%', 0],
          } as unknown as CSSProperties
        }
      />,
      { style: { opacity: 0.2, transform: 'scale(2)' } },
    );
    expect(matrixAndOrigin.props.style).toEqual({
      transform: 'matrix(1, 0, 0, 1, 10, 20) rotate(45deg)',
      transformOrigin: '10px 50% 0px',
    });

    const invalidLocalStyle = renderWeb(<WebHouse style={'color:red' as unknown as CSSProperties} />, {
      style: { opacity: 0.5 },
    });
    expect(invalidLocalStyle.props.style).toBe('color:red');
    expect(() => renderToStaticMarkup(<WebHouse style={'color:red' as unknown as CSSProperties} />)).toThrow(/style/);

    const visibleOverride = renderWeb(<WebHouse alt='Home' aria-hidden={false} />, { accessible: false });
    expect(visibleOverride.props['aria-hidden']).toBe(false);
    expect(visibleOverride.props.role).toBe('img');

    const hiddenOverride = renderWeb(<WebHouse alt='Home' accessible={false} />, { 'aria-hidden': false });
    expect(hiddenOverride.props['aria-hidden']).toBe('true');
    expect(hiddenOverride.props.role).toBeUndefined();

    const nullChild = renderWeb(<WebHouse xmlns={undefined}>{null}</WebHouse>, {
      children: <circle r={3} />,
      key: 'provider-key',
    } as unknown as WebIconProps);
    expect(nullChild.props.xmlns).toBe('http://www.w3.org/2000/svg');
    expect(findAllByTag(nullChild, 'circle')).toHaveLength(0);
  });

  it('covers pass-2 audit edge cases across native visibility/dimensions, web disabled/transforms/presentation/whitespace, and record.get', () => {
    const nativeVisibleOptIn = render(<House alt='Home' accessible />, {
      importantForAccessibility: 'no-hide-descendants',
      accessibilityElementsHidden: true,
    });
    expect(nativeVisibleOptIn.props).toMatchObject({
      accessibilityLabel: 'Home',
      accessible: true,
      accessibilityRole: 'image',
    });
    expect(nativeVisibleOptIn.props).not.toHaveProperty('importantForAccessibility');
    expect(nativeVisibleOptIn.props).not.toHaveProperty('accessibilityElementsHidden');

    const nativeAriaVisible = render(<House alt='Home' aria-hidden={false} />, {
      accessible: false,
      importantForAccessibility: 'no-hide-descendants',
    });
    expect(nativeAriaVisible.props).toMatchObject({
      accessibilityElementsHidden: false,
      accessible: true,
      accessibilityRole: 'image',
    });
    expect(nativeAriaVisible.props).not.toHaveProperty('importantForAccessibility');

    const nativeForcedHidden = render(<House alt='Home' accessible={false} />, { 'aria-hidden': false });
    expect(nativeForcedHidden.props.accessible).toBe(false);
    expect(nativeForcedHidden.props).not.toHaveProperty('aria-hidden');
    expect(nativeForcedHidden.props).not.toHaveProperty('accessibilityRole');

    const nativeAriaHidden = render(<House alt='Home' aria-hidden />);
    expect(nativeAriaHidden.props).toMatchObject({
      accessibilityElementsHidden: true,
      importantForAccessibility: 'no-hide-descendants',
    });
    expect(nativeAriaHidden.props).not.toHaveProperty('accessible');
    expect(nativeAriaHidden.props).not.toHaveProperty('accessibilityRole');

    const nativeMultiIds = render(<House aria-labelledby='heading caption' />, { alt: 'Context' });
    expect(nativeMultiIds.props.accessibilityLabelledBy).toEqual(['heading', 'caption']);
    expect(nativeMultiIds.props).not.toHaveProperty('accessibilityLabel');

    const nativeStyledDims = render(<House style={{ width: 48, height: 36 }} />);
    expect(nativeStyledDims.props).toMatchObject({ width: 48, height: 36 });

    const nativeHalfStyledDims = render(<House style={[[{ width: 48 }]]} />);
    expect(nativeHalfStyledDims.props).toMatchObject({ width: 48, height: 24 });

    const nativeExplicitAheadOfStyle = render(<House size={32} style={{ width: 48, height: 36 }} />);
    expect(nativeExplicitAheadOfStyle.props).toMatchObject({ width: 32, height: 32 });

    const submit = mock();
    const disabledWeb = renderWeb(<WebHouse disabled onPress={submit} />);
    expect(disabledWeb.props.onClick).toBeUndefined();
    expect(disabledWeb.props).not.toHaveProperty('disabled');
    expect(disabledWeb.props).not.toHaveProperty('onPress');

    const inheritedDisabledWeb = renderWeb(<WebHouse disabled />, { onPress: submit });
    expect(inheritedDisabledWeb.props.onClick).toBeUndefined();

    const reenabledWeb = renderWeb(<WebHouse disabled={false} onPress={submit} />, { disabled: true });
    expect(reenabledWeb.props.onClick).toBe(submit);

    const hiddenInheritedRole = renderWeb(<WebHouse alt='Home' accessible={false} />, { role: 'img' });
    expect(hiddenInheritedRole.props['aria-hidden']).toBe('true');
    expect(hiddenInheritedRole.props.role).toBeUndefined();

    for (const blank of [
      <WebHouse key='a' alt='   ' />,
      <WebHouse key='t' title='   ' />,
      <WebHouse key='l' aria-labelledby='   ' />,
      <WebHouse key='n' accessibilityLabelledBy={['   ']} />,
    ]) {
      const html = renderToStaticMarkup(blank);
      expect(html).toContain('aria-hidden="true"');
      expect(html).not.toContain('role="img"');
    }

    const presentationOverride = renderWeb(<WebHouse display='inline' strokeDasharray='4 2' />, {
      style: { display: 'none', strokeDasharray: '1 1', opacity: 0.6 },
    });
    expect(presentationOverride.props).toMatchObject({
      display: 'inline',
      strokeDasharray: '4 2',
      style: { opacity: 0.6 },
    });

    const topLevelTransformHtml = renderToStaticMarkup(
      <WebHouse transform={[{ rotate: '45deg' }, { translateX: 8 }]} />,
    );
    expect(topLevelTransformHtml).toContain('style="transform:rotate(45deg) translateX(8px)"');
    expect(topLevelTransformHtml).not.toContain('[object');

    const recordWithGet = {
      ...weightsMap,
      get(weight: IconWeight) {
        return this[weight];
      },
    };
    renderWeb(<Web.IconBase weights={recordWithGet} weight='bold' />);
    expect(paths('path')).toEqual(housePaths('web', 'bold'));
  });

  it('removes the click handler of a disabled icon whether it arrives as onClick or onPress', () => {
    const submit = mock();

    expect(renderWeb(<WebHouse disabled onClick={submit} />).props).not.toHaveProperty('onClick');
    expect(renderWeb(<WebHouse disabled />, { onClick: submit }).props).not.toHaveProperty('onClick');
    expect(renderWeb(<WebHouse onClick={submit} />, { disabled: true }).props).not.toHaveProperty('onClick');
    expect(renderWeb(<WebHouse disabled={false} onClick={submit} />, { disabled: true }).props.onClick).toBe(submit);
  });

  it('supports explicit native fill, native label-reference roles, null Map entries, undefined record weights, and IconBase.displayName', () => {
    expect(IconBase.displayName).toBe('IconBase');
    expect(Web.IconBase.displayName).toBe('IconBase');

    const filledNative = render(<Duotone fill='crimson' duotoneColor='gold' />);
    const nativePaths = findAllByTag(filledNative, 'Path');
    expect(nativePaths[0].props.fill).toBe('gold');
    expect(nativePaths[1].props.fill).toBe('crimson');

    const refLabeledNative = render(<House accessibilityLabelledBy='caption' />);
    expect(refLabeledNative.props.accessibilityLabelledBy).toBe('caption');
    expect(refLabeledNative.props).not.toHaveProperty('accessible');

    const clearedCrossRefNative = render(<House accessibilityLabelledBy={[]} />, {
      'aria-labelledby': 'parent',
    });
    expect(clearedCrossRefNative.props).not.toHaveProperty('aria-labelledby');
    expect(clearedCrossRefNative.props).not.toHaveProperty('accessibilityLabelledBy');

    const hiddenSubtreeDecorative = render(<House alt='' accessibilityElementsHidden />, {
      importantForAccessibility: 'no-hide-descendants',
    });
    expect(hiddenSubtreeDecorative.props).toMatchObject({
      importantForAccessibility: 'no-hide-descendants',
      accessibilityElementsHidden: true,
    });
    expect(hiddenSubtreeDecorative.props).not.toHaveProperty('accessible');

    const nullMapSvg = render(
      <IconBase
        weight='bold'
        weights={
          new Map<IconWeight, ReactNode>([
            ['regular', <Path key='r' d='M0,0' />],
            ['bold', null],
          ])
        }
      />,
    );
    expect(findAllByTag(nullMapSvg, 'Path')).toHaveLength(0);

    const undefMapSvg = render(
      <IconBase
        weight='bold'
        weights={
          new Map<IconWeight, ReactNode>([
            ['regular', <Path key='r' d='M0,0' />],
            ['bold', undefined],
          ])
        }
      />,
    );
    expect(findAllByTag(undefMapSvg, 'Path')).toHaveLength(1);

    renderWeb(<Web.IconBase weight='bold' weights={{ ...weightsMap, bold: undefined as unknown as string }} />);
    expect(paths('path')).toEqual(housePaths('web', 'regular'));
  });
});
