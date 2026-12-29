import { drawBats } from './bats';
import { boulderCenter, drawBoulder } from './boulder';
import { Effects } from './effects';
import { Row, SLOPE, groundAt, slopeAt } from './hill';
import { Landscape } from './landscape/landscape';
import { Pair, clamp, scatter } from './maths';
import { Obstacle, ObstacleKind } from './obstacles';
import { Particles } from './particles';
import { drawRock } from './rock';
import { BOULDER_RADIUS, Run } from './run';
import { Runner } from './runner';
import { Context, DARK, LIGHT, light, strokeLines } from './sketch';
import { Sky } from './sky';
import { drawFlatSnake, drawSnake } from './snake';
import { drawSoul } from './soul';
import { Water, basin, floorAt, poolAt, waterLevel } from './water';

const VIEW_HEIGHT = 620;
const NARROW_VIEW_HEIGHT = 690;
const DANGER_ZOOM = 1.32;
const NARROW_DANGER_ZOOM = 1.18;
const SNAKE_SCALE = 0.74;
const MARGIN = 400;
const ALIVE: ObstacleKind[] = ['snake', 'bats'];

export class Scene {
  readonly ahead: number;
  private readonly scale: number;
  private readonly width: number;
  private readonly height: number;
  private readonly anchor: number;
  private readonly groundLevel: number;
  private readonly dangerZoom: number;
  private readonly soulDrift: number;
  private readonly landscape: Landscape;
  private readonly water: Water;
  private readonly particles: Particles;

  private run?: Run;
  private runner!: Runner;
  private effects!: Effects;
  private drawnAt = 0;
  private zoom = 1;
  private readonly flattenedAt = new WeakMap<Obstacle, number>();

  constructor(
    private readonly context: Context,
    pixelWidth: number,
    pixelHeight: number,
    private readonly calm: boolean,
    private readonly sky: Sky,
  ) {
    const narrow = pixelWidth / pixelHeight < 1.6;
    this.scale = pixelHeight / (narrow ? NARROW_VIEW_HEIGHT : VIEW_HEIGHT);
    this.width = pixelWidth / this.scale;
    this.height = pixelHeight / this.scale;
    this.anchor = Math.min(510, Math.max(340, this.width * 0.36));
    this.groundLevel = this.height * (narrow ? 0.72 : 0.67);
    this.dangerZoom = calm ? 1 : narrow ? NARROW_DANGER_ZOOM : DANGER_ZOOM;
    this.soulDrift = narrow ? 235 : 100;
    this.ahead = this.width - this.anchor;
    this.landscape = new Landscape(context, this.width, this.height, this.anchor);
    this.water = new Water(context);
    this.particles = new Particles(context);
  }

  draw(run: Run): void {
    if (run !== this.run) this.reset(run);
    const seconds = Math.min(0.05, Math.max(0, run.time - this.drawnAt));
    this.drawnAt = run.time;

    const { context } = this;
    const left = run.x - this.anchor;
    const camera = run.x * SLOPE + (groundAt(run.x) - run.x * SLOPE) * 0.5 + this.groundLevel;
    const row: Row = (x) => camera - groundAt(x);

    context.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    context.clearRect(0, 0, this.width, this.height);
    context.lineJoin = 'round';
    context.lineCap = 'round';
    this.sky.advance(seconds);
    this.sky.draw(context, this.width, this.height);
    this.landscape.draw(run.x, this.sky.farRidge, this.sky.nearRidge);

    context.save();
    this.frameAction(run, seconds);
    context.translate(-left, 0);
    const seen = run.course.obstacles.filter(({ x }) => this.sees(x, left));
    for (const obstacle of seen) this.standing(obstacle, run, row);
    this.ground(run, left, row);
    if (run.danger && !run.crash) this.speedLines(run, row);
    const crushing = run.crash && run.ending !== 'taken';
    const rolling = this.sees(run.boulderX, left);
    if (rolling && !crushing) this.boulder(run, row);
    this.runner.draw(row, this.ahead);
    if (rolling && crushing) this.boulder(run, row);
    for (const obstacle of seen) {
      if (obstacle.kind === 'pool') this.water.draw(obstacle, run, row);
    }
    this.water.spray(run, row);
    drawSoul(context, run, row, this.soulDrift);
    this.effects.update(row, seconds, this.runner.phase);
    const surface: Row = (x) => {
      const pool = poolAt(run, x);
      return pool ? Math.min(floorAt(pool, x, row), waterLevel(pool, row)) : row(x);
    };
    this.particles.draw(surface, seconds);
    if (!this.calm) this.sky.rainfall(context, left, this.width, surface);
    context.restore();
  }

  private sees(x: number, left: number): boolean {
    return x > left - MARGIN && x < left + this.width + MARGIN;
  }

  private reset(run: Run): void {
    this.run = run;
    this.drawnAt = run.time;
    this.zoom = 1;
    this.water.clear();
    this.particles.clear();
    this.runner = new Runner(this.context, run, this.calm);
    this.effects = new Effects(run, this.water, this.particles);
  }

  private frameAction(run: Run, seconds: number): void {
    const { context } = this;
    const close = run.crash ? run.ending !== 'taken' : run.danger > 0;
    const target = close ? this.dangerZoom : 1;
    this.zoom += (target - this.zoom) * Math.min(1, seconds * 3.2);
    const closeness = this.zoom - 1;
    context.translate(this.anchor, this.groundLevel + closeness * 90);
    context.scale(this.zoom, this.zoom);
    context.translate(-this.anchor, -this.groundLevel);

    if (this.calm || run.crash || !run.danger) return;
    context.translate(Math.sin(run.time * 90) * 1.2, Math.cos(run.time * 70) * 1.2);
  }

  private ground(run: Run, left: number, row: Row): void {
    const { context } = this;
    const right = left + this.width;
    const pools = run.course.obstacles.filter(
      ({ kind, x, width }) => kind === 'pool' && x + width > left && x - width < right,
    );

    const surface = new Path2D();
    let x = left - 20;
    surface.moveTo(x, row(x));
    for (const pool of pools) {
      const start = pool.x - pool.width / 2;
      const end = pool.x + pool.width / 2;
      for (; x < start; x += 12) surface.lineTo(x, row(x));
      basin(surface, pool, row);
      x = end;
    }
    for (; x < right + 24; x += 12) surface.lineTo(x, row(x));

    const soil = new Path2D(surface);
    soil.lineTo(right + 40, this.height + 60);
    soil.lineTo(left - 40, this.height + 60);
    soil.closePath();
    context.fillStyle = DARK;
    context.fill(soil);
    context.strokeStyle = LIGHT;
    context.lineWidth = 3.2;
    context.stroke(surface);
  }

  private standing(obstacle: Obstacle, run: Run, row: Row): void {
    const { kind, x, broken } = obstacle;
    if (run.ending === 'taken' && run.crash === obstacle) return;
    if (kind === 'pool' || (broken && !ALIVE.includes(kind))) return;
    const { context } = this;
    context.save();
    context.translate(x, row(x));
    context.rotate(-Math.atan(slopeAt(x)));
    if (kind === 'bats') drawBats(context, obstacle, run, this.calm);
    else if (kind === 'snake') this.snake(obstacle, run);
    else drawRock(context, obstacle);
    context.restore();
  }

  private snake(snake: Obstacle, run: Run): void {
    const { context } = this;
    const { x } = snake;
    const bite = run.stumble === snake ? Math.min(1, run.sinceStumble / 0.32) : 0;
    const passed = x < run.x - 60 || run.crash;
    const fear = passed ? clamp((run.boulderX + 330 - x) / 130) : 0;
    const pressed = clamp((run.boulderX + 80 - x) / 80);
    if (snake.stomped || pressed === 1) {
      const flattenedAt = this.flattenedAt.get(snake) ?? run.time;
      this.flattenedAt.set(snake, flattenedAt);
      const flat = run.time - flattenedAt;
      const wobble = this.calm ? 0 : 0.55 * Math.exp(-flat * 6) * Math.sin(flat * 26);
      context.scale(1 - wobble * 0.15, 1 + wobble);
      context.scale(SNAKE_SCALE, SNAKE_SCALE);
      drawFlatSnake(context);
    } else {
      context.scale(1 + pressed * 0.4, 1 - pressed * 0.84);
      context.scale(SNAKE_SCALE, SNAKE_SCALE);
      const strike = Math.sin(bite * Math.PI);
      const alert = clamp((run.x + 470 - x) / 230);
      drawSnake(context, { time: run.time + x, alert, strike, fear: fear * (1 - strike) });
    }
  }

  private boulder(run: Run, row: Row): void {
    const x = run.boulderX;
    const { ending } = run;
    const over = ending && ending !== 'taken' ? Math.abs(x - run.bodyX) / 90 : 1;
    const bump = over < 1 ? 9 * Math.cos((over * Math.PI) / 2) : 0;
    const y = boulderCenter(x, row) - bump;
    drawBoulder(this.context, x, y, BOULDER_RADIUS, x / BOULDER_RADIUS);
  }

  private speedLines(run: Run, row: Row): void {
    if (this.calm) return;
    const { context } = this;
    const span = run.gap + 200;
    context.strokeStyle = light(0.22);
    context.lineWidth = 2;
    strokeLines(
      context,
      Array.from({ length: 6 }, (_, i) => {
        const travel = (scatter(i) * span + run.x * 0.7) % span;
        const x = run.x + 40 - travel;
        const y = row(x) - 60 - scatter(i + 9) * 170;
        const length = 34 + scatter(i + 4) * 50;
        return [
          [x, y],
          [x - length, y + length * SLOPE],
        ] as Pair[];
      }),
    );
  }
}
