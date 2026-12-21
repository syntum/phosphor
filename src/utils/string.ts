export function joinStrings(value: string | readonly string[] | undefined): string | undefined {
  if (typeof value === 'string') {
    return value.trim();
  }

  return value
    ?.map((item) => item.trim())
    .filter(Boolean)
    .join(' ');
}
