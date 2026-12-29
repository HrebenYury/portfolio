export const SLOPE = -0.13;

export function groundAt(x: number): number {
  return x * SLOPE + 16 * Math.sin(x / 260) + 5 * Math.sin(x / 110);
}

export function slopeAt(x: number): number {
  return (groundAt(x + 20) - groundAt(x - 20)) / 40;
}

export type Row = (x: number) => number;
