import { useIconContext } from '../context/use-icon-context.js';
import { inheritProps } from '../core/props.js';
import { hasOwn } from '../utils/guards.js';
import { mirrorTransform } from '../utils/svg.js';
import type { NativeIconInput, ResolvedNativeIcon, SplitNativeIconProps, SplitNativeIconRest } from './types.js';

const ARIA_HIDDEN = 'aria-hidden';
const ARIA_LABEL = 'aria-label';
const DEFAULT_COLOR = '#000';
const DEFAULT_SIZE = 24;
const DEFAULT_VIEW_BOX = '0 0 256 256';
const DEFAULT_WEIGHT = 'regular';
const ELEMENTS_HIDDEN = 'accessibilityElementsHidden';
const HIDE_DESCENDANTS = 'no-hide-descendants';
const IMPORTANT_KEY = 'importantForAccessibility';
const LABELLED_BY = 'aria-labelledby';
const NATIVE_LABEL = 'accessibilityLabel';
const NATIVE_LABELLED_BY = 'accessibilityLabelledBy';
const NATIVE_ROLE = 'accessibilityRole';
const OPACITY = 'opacity';

function parseIdTokens(value: string | readonly string[] | undefined): string | string[] | undefined {
  const list = typeof value === 'string' ? [value] : value;
  const tokens = list?.flatMap((item) => (typeof item === 'string' ? item.trim().split(/\s+/) : [])).filter(Boolean);

  return tokens?.length ? (tokens.length === 1 ? tokens[0] : tokens) : undefined;
}

function isHidden(source: NativeIconInput): boolean {
  const important = source[IMPORTANT_KEY];

  return (
    source.accessible === false ||
    source[ARIA_HIDDEN] === true ||
    source[ELEMENTS_HIDDEN] === true ||
    important === 'no' ||
    important === HIDE_DESCENDANTS
  );
}

// The last entry that has the key decides, as it does when React Native flattens the style.
function readStyleValue(style: unknown, key: 'width' | 'height' | typeof OPACITY): number | string | undefined {
  let value: unknown;

  function visit(node: unknown) {
    if (Array.isArray(node)) {
      for (const item of node) {
        visit(item);
      }
    } else if (node && typeof node === 'object' && hasOwn(node, key)) {
      value = (node as Record<string, unknown>)[key];
    }
  }

  visit(style);

  return typeof value === 'number' || typeof value === 'string' ? value : undefined;
}

function hasStyleOpacity(style: unknown): boolean {
  return Array.isArray(style)
    ? style.some(hasStyleOpacity)
    : !!style && typeof style === 'object' && hasOwn(style, OPACITY);
}

function omitStyleOpacity(style: unknown): unknown {
  if (Array.isArray(style)) {
    return style.map(omitStyleOpacity);
  }

  if (style && typeof style === 'object' && hasOwn(style, OPACITY)) {
    const { opacity, ...rest } = style as Record<string, unknown>;

    return rest;
  }

  return style;
}

function splitProps({ alt, size, style, title, xmlns, ...rest }: NativeIconInput): SplitNativeIconProps {
  rest.width ??= size ?? readStyleValue(style, 'width');
  rest.height ??= size ?? readStyleValue(style, 'height');

  return {
    label: rest[ARIA_LABEL] ?? rest[NATIVE_LABEL] ?? alt ?? title,
    style: style || undefined,
    rest,
  };
}

function pruneNativeContext(
  context: SplitNativeIconRest,
  props: NativeIconInput,
  localLabel: string | undefined,
  label: string | undefined,
  explicitLabelledBy: boolean,
  activeLabelledBy: boolean,
) {
  const localVisibility =
    props.accessible !== undefined ||
    props[ARIA_HIDDEN] !== undefined ||
    props[ELEMENTS_HIDDEN] !== undefined ||
    props[IMPORTANT_KEY] !== undefined;

  Reflect.deleteProperty(context, 'key');
  Reflect.deleteProperty(context, 'ref');

  if (localLabel != null || explicitLabelledBy) {
    delete context[LABELLED_BY];
    delete context[NATIVE_LABELLED_BY];
  }

  if (activeLabelledBy) {
    delete context[ARIA_LABEL];
    delete context[NATIVE_LABEL];
  }

  if (label === '' || props[NATIVE_ROLE] !== undefined) {
    delete context.role;
  }

  if (label === '' || props.role !== undefined) {
    delete context[NATIVE_ROLE];
  }

  if (label === '') {
    delete context.accessible;
  }

  if (localVisibility) {
    delete context.accessible;

    if (!isHidden(props) || !isHidden(context)) {
      delete context[ARIA_HIDDEN];
      delete context[ELEMENTS_HIDDEN];
      delete context[IMPORTANT_KEY];
    }
  }
}

export function useNativeIcon(props: NativeIconInput): ResolvedNativeIcon {
  const inheritedContext = useIconContext(splitProps);
  const { label: localLabel, style, rest } = splitProps(props);
  const explicitLabelledBy = props[LABELLED_BY] !== undefined || props[NATIVE_LABELLED_BY] !== undefined;
  const activeLabelledBy =
    localLabel == null && Boolean(parseIdTokens(props[LABELLED_BY]) ?? parseIdTokens(props[NATIVE_LABELLED_BY]));
  const label = localLabel ?? (activeLabelledBy ? undefined : inheritedContext?.label);
  const inherited = inheritedContext?.style;

  if (inheritedContext) {
    pruneNativeContext(inheritedContext.rest, props, localLabel, label, explicitLabelledBy, activeLabelledBy);
    inheritProps(rest, inheritedContext.rest);
  }

  const ariaIds = label === '' ? undefined : parseIdTokens(rest[LABELLED_BY]);
  const nativeIds = label === '' ? undefined : parseIdTokens(rest[NATIVE_LABELLED_BY]);

  if (ariaIds === undefined) {
    delete rest[LABELLED_BY];
  }

  if (nativeIds !== undefined) {
    rest[NATIVE_LABELLED_BY] = nativeIds;
  } else if (ariaIds !== undefined) {
    rest[NATIVE_LABELLED_BY] = ariaIds;
  } else {
    delete rest[NATIVE_LABELLED_BY];
  }

  if (rest[ARIA_HIDDEN] !== undefined) {
    rest[ELEMENTS_HIDDEN] ??= rest[ARIA_HIDDEN];

    if (rest[ARIA_HIDDEN] === true) {
      rest[IMPORTANT_KEY] ??= HIDE_DESCENDANTS;
    }
  }

  if (label === '' || (label !== undefined && !label.trim())) {
    delete rest[NATIVE_LABEL];
    delete rest[ARIA_LABEL];
  } else if (label !== undefined) {
    rest[NATIVE_LABEL] = label;

    if (rest[ARIA_LABEL] !== undefined) {
      rest[ARIA_LABEL] = label;
    }

    if (!isHidden(rest)) {
      rest.accessible ??= true;

      if (rest.role == null) {
        rest[NATIVE_ROLE] ??= 'image';
      }
    }
  }

  const { children, duotoneColor, duotoneOpacity, mirrored, weight, ...svgProps } = rest;
  // react-native-svg looks for a style transform one array level deep, so the merge must not nest its inputs.
  let mergedStyle: SplitNativeIconProps['style'] =
    inherited && style ? [inherited, style].flat() : (style ?? inherited);

  // react-native-svg applies a style opacity to its view and again to its inner group, but its opacity prop to the
  // view alone, so the value moves to the prop and is drawn once. The order is the one the Web renderer gets from
  // CSS: a style beats the attribute, and a local attribute replaces the provider's style. The key leaves every
  // entry, because on an update React Native restores an earlier entry's value over a later undefined one.
  if (hasStyleOpacity(mergedStyle)) {
    const styleOpacity = readStyleValue(mergedStyle, OPACITY);

    if (styleOpacity !== undefined && (props.opacity == null || readStyleValue(style, OPACITY) !== undefined)) {
      svgProps.opacity = styleOpacity;
    }

    mergedStyle = omitStyleOpacity(mergedStyle) as SplitNativeIconProps['style'];
  }

  svgProps.width ??= DEFAULT_SIZE;
  svgProps.height ??= DEFAULT_SIZE;
  svgProps.color ??= DEFAULT_COLOR;
  svgProps.viewBox ??= DEFAULT_VIEW_BOX;

  return {
    children,
    duotoneColor,
    duotoneOpacity,
    mirror: mirrored ? mirrorTransform(svgProps.viewBox) : undefined,
    svgProps: {
      ...svgProps,
      style: mergedStyle,
    },
    weight: weight ?? DEFAULT_WEIGHT,
  };
}
