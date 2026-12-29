export type Pair = readonly [number, number];

export interface Point {
  x: number;
  y: number;
}

export function clamp(t: number): number {
  return Math.min(1, Math.max(0, t));
}

export function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smooth(t: number): number {
  const clamped = clamp(t);
  return clamped * clamped * (3 - 2 * clamped);
}

export function curve(a: number, b: number, c: number, d: number, t: number): number {
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}

export function scatter(n: number): number {
  const value = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return value - Math.floor(value);
}

export function moved(
  points: readonly Pair[],
  x: number,
  y: number,
  scaleX = 1,
  scaleY = scaleX,
): Pair[] {
  return points.map(([px, py]) => [x + px * scaleX, y + py * scaleY]);
}
