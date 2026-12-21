import { hasOwn } from '../utils/guards.js';

// Both renderers normalize local aliases before filling in provider defaults.
export function inheritProps(props: Record<string, unknown>, defaults: Record<string, unknown>) {
  for (const key in defaults) {
    if (!hasOwn(defaults, key) || key === '__proto__' || defaults[key] === undefined) {
      continue;
    }

    if (key === 'children' ? props.children === undefined : props[key] == null) {
      props[key] = defaults[key];
    }
  }
}
