export function assignOwn(target: Record<string, unknown>, source: object) {
  for (const [key, value] of Object.entries(source)) {
    if (key !== '__proto__') {
      target[key] = value;
    }
  }
}

export function flattenObjects(
  value: unknown,
  target: Record<string, unknown> = {},
): Record<string, unknown> | undefined {
  if (Array.isArray(value)) {
    for (const item of value) {
      flattenObjects(item, target);
    }
  } else if (value && typeof value === 'object') {
    assignOwn(target, value);
  }

  return Object.keys(target).length ? target : undefined;
}
