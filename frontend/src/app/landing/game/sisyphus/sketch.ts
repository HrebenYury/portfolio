import { Pair } from './maths';

export const LIGHT = '#f4f4f2';
export const DARK = '#080808';

export type Context = CanvasRenderingContext2D;

export function light(strength: number): string {
  return `rgb(244 244 242 / ${strength})`;
}

export function shade(strength: number): string {
  return `rgb(8 8 8 / ${strength})`;
}

export function circle(x: number, y: number, radius: number): Path2D {
  const path = new Path2D();
  path.arc(x, y, radius, 0, Math.PI * 2);
  return path;
}

export function polygon(points: readonly Pair[]): Path2D {
  const path = new Path2D();
  for (const [x, y] of points) path.lineTo(x, y);
  path.closePath();
  return path;
}

export function strokeLines(context: Context, lines: readonly (readonly Pair[])[]): void {
  context.beginPath();
  for (const line of lines) {
    line.forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
  }
  context.stroke();
}

export function outline(context: Context, path: Path2D, width: number): void {
  context.strokeStyle = LIGHT;
  context.lineWidth = width * 2;
  context.stroke(path);
  context.fillStyle = DARK;
  context.fill(path);
}
