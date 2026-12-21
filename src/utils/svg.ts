export function mirrorTransform(viewBox: string): string {
  const parts = viewBox
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  const flipX = parts.length === 4 && parts.every(Number.isFinite) ? parts[0] * 2 + parts[2] : 256;

  return `translate(${flipX}, 0) scale(-1, 1)`;
}
