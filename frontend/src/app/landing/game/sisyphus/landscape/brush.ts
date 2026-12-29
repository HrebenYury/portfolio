import { Pair, mix, scatter, smooth } from '../maths';
import { Context, DARK, circle, polygon, strokeLines, light } from '../sketch';

export const FOOT = 190;
export const FLAME = '#f0a35e';

const NODE = 36;
const REACH = 460;

export interface Stretch {
  start: number;
  left: number;
  right: number;
}

export class Brush {
  far = '';
  near = '';
  travelled = 0;
  span: Stretch = { start: 0, left: 0, right: 0 };

  constructor(
    readonly context: Context,
    readonly width: number,
    readonly height: number,
    readonly anchor: number,
  ) {}

  solid(path: Path2D, fill: string, line: number, tint = 0): void {
    const { context } = this;
    context.globalCompositeOperation = 'destination-out';
    context.fillStyle = DARK;
    context.fill(path);
    context.globalCompositeOperation = 'source-over';
    context.fillStyle = fill;
    context.fill(path);
    if (tint) {
      context.fillStyle = light(tint);
      context.fill(path);
    }
    context.strokeStyle = light(line);
    context.lineWidth = 1.6;
    context.stroke(path);
  }

  block(
    x: number,
    y: number,
    wide: number,
    tall: number,
    fill: string,
    line: number,
    tint = 0,
  ): void {
    const path = new Path2D();
    path.rect(x, y, wide, tall);
    this.solid(path, fill, line, tint);
  }

  limbs(lines: readonly (readonly Pair[])[], thick: number, fill: string, tint: number): void {
    const { context } = this;
    context.strokeStyle = light(0.55);
    context.lineWidth = thick + 3;
    strokeLines(context, lines);
    context.lineWidth = thick;
    context.globalCompositeOperation = 'destination-out';
    context.strokeStyle = DARK;
    strokeLines(context, lines);
    context.globalCompositeOperation = 'source-over';
    context.strokeStyle = fill;
    strokeLines(context, lines);
    context.strokeStyle = light(tint);
    strokeLines(context, lines);
  }

  glow(x: number, y: number, radius: number, strength: number): void {
    const { context } = this;
    const shine = context.createRadialGradient(x, y, 2, x, y, radius);
    shine.addColorStop(0, `rgb(240 163 94 / ${strength})`);
    shine.addColorStop(1, 'rgb(240 163 94 / 0)');
    context.fillStyle = shine;
    context.fill(circle(x, y, radius));
  }

  fire(x: number, base: number, seed: number, size: number): void {
    const { context } = this;
    const sway = Math.sin(seed * 0.03) * 4;
    context.save();
    context.translate(x, base);
    context.scale(size, size);
    this.glow(0, -12, 70, 0.42);
    context.fillStyle = FLAME;
    context.beginPath();
    context.moveTo(-9, 0);
    context.quadraticCurveTo(-13, -14, sway, -35);
    context.quadraticCurveTo(14, -14, 9, 0);
    context.fill();
    context.restore();
  }

  ridge(level: number, size: number, seed: number, fill: string, line: number): void {
    this.terrain(NODE, (i) => [[0, this.ridgeTop(i * NODE, level, size, seed)]], fill, line);
  }

  spikes(level: number, size: number, seed: number, fill: string, line: number): void {
    const step = 58;
    const foot = this.height * level;
    this.terrain(
      step,
      (i) => {
        const tall = size * (0.3 + scatter(i + seed) ** 1.6 * 0.9);
        const lean = (scatter(i + seed * 3) - 0.5) * 22;
        return [
          [step * -0.5, foot + scatter(i + 0.3) * 12],
          [step * -0.2 + lean * 0.4, foot - tall * 0.52],
          [lean, foot - tall],
          [step * 0.16 + lean * 0.5, foot - tall * 0.44],
        ];
      },
      fill,
      line,
    );
  }

  terrain(
    step: number,
    shape: (index: number) => readonly Pair[],
    fill: string,
    line: number,
  ): Pair[] {
    const { context } = this;
    const { start, left, right } = this.span;
    const origin = start - this.anchor;
    const from = Math.floor((Math.max(left - FOOT, -90) - origin) / step) - 1;
    const to = Math.ceil((Math.min(right + FOOT, this.width + 90) - origin) / step) + 1;
    const points: Pair[] = [];
    for (let i = from; i <= to; i++) {
      for (const [dx, y] of shape(i)) {
        const x = origin + i * step + dx;
        const beyond = Math.max(0, left - x, x - right) / FOOT;
        points.push([x, mix(y, this.height * 0.9, smooth(beyond))]);
      }
    }
    const [first, last] = [points[0][0], points[points.length - 1][0]];
    const bottom = this.height + 60;
    const body = polygon([...points, [last, bottom], [first, bottom]]);
    context.globalCompositeOperation = 'destination-out';
    context.fillStyle = DARK;
    context.fill(body);
    context.globalCompositeOperation = 'source-over';
    context.fillStyle = fill;
    context.fill(body);
    context.strokeStyle = light(line);
    context.lineWidth = 1.6;
    if (line) strokeLines(context, [points]);
    return points;
  }

  groundAt(x: number, level: number, size: number, seed: number): number {
    return this.ridgeTop(x - this.span.start + this.anchor, level, size, seed);
  }

  private ridgeTop(at: number, level: number, size: number, seed: number): number {
    const height = (i: number): number => {
      const peak = Math.abs(Math.sin((i * NODE) / (190 + seed * 7) + seed));
      return this.height * level - size * (peak + scatter(i + seed * 91) * 0.22);
    };
    const i = Math.floor(at / NODE);
    return mix(height(i), height(i + 1), at / NODE - i);
  }

  water(level: number, line: number): void {
    this.terrain(NODE, () => [[0, this.height * level]], this.near, line);
  }

  glints(level: number, depth: number): void {
    const { context } = this;
    const lines: Pair[][] = [];
    this.each(20, 34, (x, i) => {
      const nearness = scatter(i + 0.2) ** 1.3;
      const y = this.height * level + 9 + nearness * depth;
      const length = mix(8, 34, nearness) * (0.7 + scatter(i + 0.6) * 0.6);
      lines.push([
        [x, y],
        [x + length * 0.5, y - 2],
        [x + length, y],
      ]);
    });
    context.strokeStyle = light(0.26);
    context.lineWidth = 1.7;
    strokeLines(context, lines);
  }

  once(share: number, draw: (x: number) => void): void {
    const { start, right } = this.span;
    const x = mix(start, right, share);
    if (x > -REACH && x < this.width + REACH) draw(x);
  }

  each(first: number, period: number, draw: (x: number, index: number) => void): void {
    const { start, right } = this.span;
    const from = Math.max(0, Math.floor((-REACH - start - first) / period));
    for (let i = from; ; i++) {
      const x = start + first + i * period;
      if (x > Math.min(right - 30, this.width + REACH)) return;
      draw(x, i);
    }
  }
}
