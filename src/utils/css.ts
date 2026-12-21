export function formatCssMatrix(args: readonly unknown[]): string | undefined {
  if (args.length !== 6 && args.length !== 9 && args.length !== 16) {
    return undefined;
  }

  const fn = args.length === 16 ? 'matrix3d' : 'matrix';
  const elements = args.length === 9 ? [args[0], args[1], args[3], args[4], args[6], args[7]] : args;

  return `${fn}(${elements.map(String).join(', ')})`;
}

export function formatCssTransform(items: readonly unknown[]): string {
  return items
    .flatMap((item: unknown) => {
      const entry = item && typeof item === 'object' ? Object.entries(item as Record<string, unknown>)[0] : undefined;

      if (!entry) {
        return [];
      }

      const [key, value] = entry;
      const args: readonly unknown[] = Array.isArray(value) ? value : [value];

      if (key === 'matrix') {
        return formatCssMatrix(args) ?? [];
      }

      const lengths = /^(translate|perspective)/.test(key);
      const values = args.map((v) => (lengths && typeof v === 'number' ? `${v}px` : String(v)));

      return `${key}(${values.join(', ')})`;
    })
    .join(' ');
}

export function formatCssLengthList(values: readonly unknown[]): string {
  return values.map((v: unknown) => (typeof v === 'number' ? `${v}px` : String(v))).join(' ');
}
