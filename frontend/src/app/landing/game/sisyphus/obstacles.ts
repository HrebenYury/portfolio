import { clamp, mix, scatter } from './maths';

export type ObstacleKind = 'stone' | 'crag' | 'bats' | 'pool' | 'snake';

export interface Obstacle {
  kind: ObstacleKind;
  x: number;
  width: number;
  height: number;
  touched: boolean;
  broken: boolean;
  stomped: boolean;
}

export const ROCK = [
  [-0.5, 0.08],
  [-0.44, -0.26],
  [-0.3, -0.41],
  [-0.25, -0.71],
  [-0.08, -1],
  [0.09, -0.94],
  [0.23, -0.61],
  [0.35, -0.49],
  [0.41, -0.18],
  [0.5, 0.08],
] as const;

const FOOTING = 0.12;

const SIZES: Record<ObstacleKind, { width: number; height: number }> = {
  stone: { width: 78, height: 42 },
  crag: { width: 135, height: 150 },
  bats: { width: 150, height: 84 },
  pool: { width: 290, height: 27 },
  snake: { width: 54, height: 66 },
};

const UNLOCKED_AT: Record<ObstacleKind, number> = {
  stone: 0,
  pool: 0,
  crag: 25,
  snake: 45,
  bats: 65,
};

const COMBOS_FROM = 100;
const COMBO_CHANCE = 0.35;
const COMBO_SECONDS = 1.3;
const COMBOS: ObstacleKind[][] = [
  ['stone', 'stone'],
  ['pool', 'snake'],
  ['stone', 'bats'],
  ['bats', 'pool'],
  ['snake', 'crag'],
  ['stone', 'pool', 'stone'],
];

export function createObstacle(kind: ObstacleKind, x: number): Obstacle {
  return { kind, x, ...SIZES[kind], touched: false, broken: false, stomped: false };
}

export function sideOf({ x }: Obstacle): number {
  return scatter(x) > 0.5 ? 1 : -1;
}

function rockAt(share: number): number {
  const i = Math.max(
    1,
    ROCK.findIndex(([x]) => x >= share),
  );
  const [[fromX, fromY], [toX, toY]] = [ROCK[i - 1], ROCK[i]];
  return -mix(fromY, toY, clamp((share - fromX) / (toX - fromX)));
}

export function topOf(rock: Obstacle, x: number): number {
  const share = ((x - rock.x) / rock.width) * sideOf(rock);
  const steps = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1];
  return rock.height * Math.max(...steps.map((step) => rockAt(share + step * FOOTING)));
}

export class Course {
  readonly obstacles: Obstacle[] = [];
  private queue: ObstacleKind[] = [];
  private last?: ObstacleKind;

  constructor(
    private next: number,
    private readonly random: () => number,
  ) {}

  extend(until: number, speed: number, unitsPerMeter: number): void {
    while (this.next < until) {
      const kind = this.queue.shift() ?? this.pick(this.next / unitsPerMeter);
      const obstacle = createObstacle(kind, this.next + SIZES[kind].width / 2);
      this.obstacles.push(obstacle);
      this.last = kind;

      const seconds = this.queue.length ? COMBO_SECONDS : 1.45 + this.random() * 0.9;
      this.next += obstacle.width + speed * seconds;
    }
  }

  forget(behind: number): void {
    while (this.obstacles.length && this.obstacles[0].x < behind) this.obstacles.shift();
  }

  private pick(meters: number): ObstacleKind {
    if (meters > COMBOS_FROM && this.random() < COMBO_CHANCE) {
      const combo = COMBOS[Math.floor(this.random() * COMBOS.length)];
      this.queue = combo.slice(1);
      return combo[0];
    }
    const open = (Object.keys(UNLOCKED_AT) as ObstacleKind[]).filter(
      (kind) => UNLOCKED_AT[kind] <= meters && kind !== this.last,
    );
    return open[Math.floor(this.random() * open.length)];
  }
}
