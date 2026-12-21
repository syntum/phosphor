import type { CSSProperties } from 'react';

import { useIconContext } from '../context/use-icon-context.js';
import { inheritProps } from '../core/props.js';
import { formatCssLengthList, formatCssTransform } from '../utils/css.js';
import { hasOwn } from '../utils/guards.js';
import { assignOwn, flattenObjects } from '../utils/object.js';
import { joinStrings } from '../utils/string.js';
import { mirrorTransform } from '../utils/svg.js';
import type { ResolvedWebIcon, SplitWebIconProps, WebDefaults, WebIconInput } from './types.js';

const { isArray } = Array;

const ARIA_HIDDEN = 'aria-hidden';
const ARIA_LABEL = 'aria-label';
const CURRENT_COLOR = 'currentColor';
const ELEMENTS_HIDDEN = 'accessibilityElementsHidden';
const IMPORTANT_KEY = 'importantForAccessibility';
const LABELLED_BY = 'aria-labelledby';
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

const nonStylePattern =
  /^(?:accessible|accessibility|aria-|children|className|data-|disabled|duotone|id|important|mirrored|on[A-Z]|role|style|tabIndex|title|viewBox|weight|xmlns)/;

const defaults = {
  fill: CURRENT_COLOR,
  height: '1em',
  viewBox: '0 0 256 256',
  weight: 'regular',
  width: '1em',
} satisfies WebDefaults;

const roleMap: Readonly<Record<string, string>> = {
  adjustable: '',
  drawerlayout: '',
  dropdownlist: '',
  header: 'heading',
  horizontalscrollview: '',
  iconmenu: '',
  image: 'img',
  imagebutton: 'button',
  keyboardkey: '',
  pager: '',
  scrollview: '',
  slidingdrawer: '',
  summary: '',
  tabbar: 'tablist',
  text: '',
  togglebutton: 'button',
  viewgroup: '',
  webview: '',
};

function hasPresentationOverride(props: SplitWebIconProps, key: string): boolean {
  return !nonStylePattern.test(key) && (props as Record<string, unknown>)[key] != null;
}

// Normalize aliases before inheriting any values from the provider.
function splitProps({
  accessibilityHint,
  accessibilityLabel,
  accessibilityLabelledBy,
  accessibilityRole,
  accessibilityState,
  accessibilityValue,
  alt,
  dangerouslySetInnerHTML,
  size,
  testID,
  transform,
  ...rest
}: WebIconInput): SplitWebIconProps {
  const props: SplitWebIconProps = rest;

  if (typeof transform === 'string') {
    props.transform = transform;
  }

  if (isArray(props.style)) {
    props.style = flattenObjects(props.style);
  } else if (!props.style) {
    props.style = undefined;
  }

  if (isArray(transform)) {
    const cssTransform = formatCssTransform(transform);

    if (cssTransform) {
      if (!props.style) {
        props.style = { transform: cssTransform };
      } else if (typeof props.style === 'object' && props.style.transform == null) {
        props.style = { ...props.style, transform: cssTransform };
      }
    }
  }

  props.width ??= size;
  props.height ??= size;
  props.role ??=
    accessibilityRole && hasOwn(roleMap, accessibilityRole)
      ? roleMap[accessibilityRole] || undefined
      : accessibilityRole || undefined;
  props['data-testid'] ??= testID;
  props[ARIA_LABEL] ??= accessibilityLabel ?? alt;
  props[LABELLED_BY] = joinStrings(props[LABELLED_BY]) ?? joinStrings(accessibilityLabelledBy);

  return props;
}

function mergeStyle(context: CSSProperties | undefined, props: SplitWebIconProps): CSSProperties | undefined {
  const local = props.style;

  if (local && typeof local !== 'object') {
    return local;
  }

  const single = local ?? context;
  const overrides =
    context &&
    typeof context === 'object' &&
    Object.keys(context).some(
      (key) => (context as Record<string, unknown>)[key] != null && hasPresentationOverride(props, key),
    );

  if (
    !single ||
    ((!context || !local) && !overrides && !isArray(single.transform) && !isArray(single.transformOrigin))
  ) {
    return single;
  }

  const merged: Record<string, unknown> = {};

  if (context && typeof context === 'object') {
    assignOwn(merged, context);

    for (const key of Object.keys(merged)) {
      if (hasPresentationOverride(props, key)) {
        delete merged[key];
      }
    }
  }

  if (local) {
    assignOwn(merged, local);
  }

  for (const key of Object.keys(merged)) {
    if (merged[key] === undefined) {
      delete merged[key];
    }
  }

  if (isArray(merged.transform)) {
    merged.transform = formatCssTransform(merged.transform);
  }

  if (isArray(merged.transformOrigin)) {
    merged.transformOrigin = formatCssLengthList(merged.transformOrigin);
  }

  return local || Object.keys(merged).length ? merged : undefined;
}

function pruneWebContext(
  context: SplitWebIconProps,
  input: WebIconInput,
  props: SplitWebIconProps,
  localName: string | undefined,
  effectiveName: string | undefined,
  explicitRole: boolean,
) {
  const explicitLabelledBy = input[LABELLED_BY] !== undefined || input.accessibilityLabelledBy !== undefined;
  const localVisibility =
    input[ARIA_HIDDEN] !== undefined ||
    input.accessible !== undefined ||
    input[ELEMENTS_HIDDEN] !== undefined ||
    input[IMPORTANT_KEY] !== undefined;

  Reflect.deleteProperty(context, 'key');
  Reflect.deleteProperty(context, 'ref');
  delete context.style;

  if (explicitLabelledBy) {
    delete context[LABELLED_BY];
  }

  if (localName != null || props[LABELLED_BY]) {
    delete context[ARIA_LABEL];
    delete context[LABELLED_BY];
    delete context.title;
  }

  if (explicitRole || effectiveName === '') {
    delete context.role;
  }

  if (localVisibility) {
    delete context[ARIA_HIDDEN];
    delete context.accessible;
    delete context[ELEMENTS_HIDDEN];
    delete context[IMPORTANT_KEY];
  }

  if (input.onClick !== undefined || input.onPress !== undefined) {
    delete context.onClick;
    delete context.onPress;
  }

  if (input.transform !== undefined) {
    delete context.transform;
  }
}

export function useWebIcon(input: WebIconInput): ResolvedWebIcon {
  const context = useIconContext(splitProps);
  const props = splitProps(input);
  const explicitRole = input.role !== undefined || input.accessibilityRole !== undefined;
  const localName = props[ARIA_LABEL] ?? props.title;
  const effectiveName = localName ?? (props[LABELLED_BY] ? undefined : (context?.[ARIA_LABEL] ?? context?.title));

  const mergedStyle = mergeStyle(context?.style, props);

  if (context) {
    pruneWebContext(context, input, props, localName, effectiveName, explicitRole);
    inheritProps(props, context);
  }

  props.style = mergedStyle;
  inheritProps(props, defaults);

  const {
    accessibilityElementsHidden,
    accessible,
    children,
    color,
    disabled,
    duotoneColor,
    duotoneOpacity,
    fill = defaults.fill,
    importantForAccessibility: important,
    mirrored,
    onPress,
    title,
    viewBox = defaults.viewBox,
    weight = defaults.weight,
    ...rest
  } = props;

  if (disabled) {
    delete rest.onClick;
  } else {
    rest.onClick ??= onPress;
  }

  if (rest.xmlns === undefined) {
    delete rest.xmlns;
  }

  if (!rest[ARIA_LABEL]?.trim()) {
    delete rest[ARIA_LABEL];
  }

  if (effectiveName === '' || !rest[LABELLED_BY]) {
    delete rest[LABELLED_BY];
  }

  if (!rest.role) {
    delete rest.role;
  }

  const cleanTitle = effectiveName === '' || !title?.trim() ? undefined : title;
  const labeled = rest[ARIA_LABEL] || cleanTitle || rest[LABELLED_BY];

  if (
    effectiveName === '' ||
    accessible === false ||
    accessibilityElementsHidden ||
    important === 'no' ||
    important === 'no-hide-descendants' ||
    (!labeled && rest.role == null)
  ) {
    rest[ARIA_HIDDEN] ??= 'true';
  } else if (labeled && String(rest[ARIA_HIDDEN]) !== 'true') {
    rest.role ??= 'img';
  }

  if (!explicitRole && String(rest[ARIA_HIDDEN]) === 'true') {
    delete rest.role;
  }

  const svgProps = {
    color: color === CURRENT_COLOR ? undefined : color,
    fill,
    viewBox,
    xmlns: SVG_NAMESPACE,
    ...rest,
  };

  return {
    children,
    duotoneColor,
    duotoneOpacity,
    mirror: mirrored ? mirrorTransform(viewBox) : undefined,
    svgProps,
    title: cleanTitle,
    weight,
  };
}
