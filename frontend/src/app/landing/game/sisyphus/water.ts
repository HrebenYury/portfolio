import { Row } from './hill';
import { Obstacle } from './obstacles';
import { Run } from './run';
import { mix, smooth } from './maths';
import { Context, circle, polygon, strokeLines } from './sketch';

interface Splash {
  x: number;
  at: number;
  force: number;
}

export const WATER_LIGHT = '#a9e2ff';

export function waterLevel({ x, width }: Obstacle, row: Row): number {
  return Math.max(row(x - width / 2), row(x + width / 2)) + 2;
}

export function floorAt(pool: Obstacle, x: number, row: Row): number {
  const start = pool.x - pool.width / 2;
  const end = pool.x + pool.width / 2;
  const edge = Math.max(0, Math.min(1, (x - start) / 74, (end - x) / 32));
  return mix(row(x), waterLevel(pool, row) + pool.height, smooth(edge));
}

export function poolAt({ course }: Run, at: number): Obstacle | undefined {
  return course.obstacles.find(
    ({ kind, x, width }) => kind === 'pool' && Math.abs(x - at) < width / 2,
  );
}

export function basin(path: Path2D, pool: Obstacle, row: Row): void {
  const start = pool.x - pool.width / 2;
  for (let i = 0; i <= 30; i++) {
    const x = start + (pool.width * i) / 30;
    path.lineTo(x, floorAt(pool, x, row));
  }
}

export class Water {
  private splashes: Splash[] = [];

  constructor(private readonly context: Context) {}

  get still(): boolean {
    return !this.splashes.length;
  }

  clear(): void {
    this.splashes = [];
  }

  splash(x: number, at: number, force: number): void {
    this.splashes.push({ x, at, force });
  }

  draw(pool: Obstacle, run: Run, row: Row): void {
    const { context } = this;
    const start = pool.x - pool.width / 2;
    const end = pool.x + pool.width / 2;
    const level = waterLevel(pool, row);
    const wading = run.move === 'wade' ? 1 : 0;
    const waves: [number, number][] = [];
    for (let x = start; x <= end; x += 4) {
      const ahead = (x - run.x - 24) / 15;
      const behind = (x - run.x + 26) / 26;
      const wake = wading * (Math.exp(-(behind ** 2)) * 2.5 - Math.exp(-(ahead ** 2)) * 6);
      const swell = Math.sin(x * 0.07 + run.time * 3) * 1.4;
      waves.push([x, level + swell + wake + this.ripples(x, run.time)]);
    }

    context.save();
    const inside = new Path2D();
    inside.moveTo(start, row(start) - 40);
    basin(inside, pool, row);
    inside.lineTo(end, row(end) - 40);
    context.clip(inside);
    const depth = context.createLinearGradient(0, level, 0, level + pool.height);
    depth.addColorStop(0, 'rgb(84 188 240 / 0.74)');
    depth.addColorStop(1, 'rgb(22 96 168 / 0.86)');
    context.fillStyle = depth;
    context.fill(polygon([[start, level + 60], ...waves, [end, level + 60]]));
    context.strokeStyle = WATER_LIGHT;
    context.lineWidth = 2.8;
    strokeLines(context, [waves]);
    context.strokeStyle = 'rgb(190 232 255 / 0.6)';
    context.lineWidth = 1.8;
    strokeLines(
      context,
      [
        [-34, 9, 26],
        [18, 14, 22],
        [52, 8, 16],
      ].map(([dx, dy, length]) => [
        [pool.x + dx, level + dy],
        [pool.x + dx + length, level + dy],
      ]),
    );
    context.restore();
  }

  spray(run: Run, row: Row): void {
    const { context } = this;
    this.splashes = this.splashes.filter(({ at }) => run.time - at < 1.5);
    for (const { x, at, force } of this.splashes) {
      const t = (run.time - at) / 0.28;
      const pool = poolAt(run, x);
      if (t >= 1 || !pool) continue;
      const level = waterLevel(pool, row) + 2;
      const height = Math.sin(t ** 0.6 * Math.PI) * 25 * force;
      context.globalAlpha = 0.8 * (1 - t ** 2);
      context.fillStyle = WATER_LIGHT;
      for (const [side, size] of [
        [-1, 0.75],
        [1, 1],
      ]) {
        const base = x + side * (7 + t * 15);
        const tipX = base + side * (10 + t * 9) * force;
        const tipY = level - height * size;
        const curl = new Path2D();
        curl.moveTo(base - side * 13, level);
        curl.quadraticCurveTo(base - side, level - height * 0.35 * size, tipX - side * 3, tipY - 2);
        curl.quadraticCurveTo(tipX + side * 5, tipY - 2, tipX + side * 2, tipY + 4);
        curl.quadraticCurveTo(base + side * 9, mix(level, tipY, 0.4), base + side * 11, level);
        context.fill(curl);
        context.fill(circle(tipX + side * (5 + t * 9), tipY - 6 * size, 2.1));
        context.fill(circle(tipX - side * 7, tipY - 7 * size, 1.5));
      }
    }
    context.globalAlpha = 1;
  }

  private ripples(x: number, time: number): number {
    return this.splashes.reduce((height, { x: from, at, force }) => {
      const age = time - at;
      const front = Math.abs(x - from) - age * 150;
      return height - force * 7 * Math.exp(-age * 3.2 - (front / 16) ** 2) * Math.cos(front / 9);
    }, 0);
  }
}
