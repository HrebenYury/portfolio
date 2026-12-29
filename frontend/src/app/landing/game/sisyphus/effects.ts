import { Row } from './hill';
import { Obstacle } from './obstacles';
import { Particles } from './particles';
import { Run } from './run';
import { Water, floorAt, poolAt, waterLevel } from './water';

export class Effects {
  private landings: number;
  private readonly smashed: WeakSet<Obstacle>;
  private fell: boolean;
  private surfaced: boolean;
  private splashedStep = 1;
  private wetUntil = 0;

  constructor(
    private readonly run: Run,
    private readonly water: Water,
    private readonly particles: Particles,
  ) {
    this.landings = run.landings;
    this.smashed = new WeakSet(
      run.course.obstacles.filter(({ broken, stomped }) => broken || stomped),
    );
    this.fell = run.knocked === 1;
    this.surfaced = this.fell && run.sincePassed > 0;
  }

  update(row: Row, seconds: number, phase: number): void {
    if (seconds === 0) return;
    const { run } = this;
    for (const obstacle of run.course.obstacles) {
      if ((obstacle.broken || obstacle.stomped) && !this.smashed.has(obstacle))
        this.smash(obstacle, row);
    }
    if (run.landings !== this.landings) this.dust(run.x, (x) => row(x) - run.lift, 40, 9, 110);
    this.landings = run.landings;
    this.fall(row);
    this.wade(row, seconds, phase);
    this.kickUpDust(row, seconds);
  }

  private smash(obstacle: Obstacle, row: Row): void {
    const { run, particles } = this;
    const { kind, x } = obstacle;
    this.smashed.add(obstacle);
    if (kind === 'pool') this.drops(x, row(x), 70, 26, run.speed);
    else if (kind === 'snake') this.dust(x, row, 60, 14, 170);
    else if (kind !== 'bats') {
      particles.shatter(obstacle, row(x), run.speed);
      this.dust(x, row, obstacle.width, 18, 200);
    }
  }

  private fall(row: Row): void {
    const { run, water } = this;
    const { ending, knocked, bodyX: x } = run;
    if (!ending || ending === 'taken') return;
    const down = ending === 'felled' ? run.sinceCrash > 0.38 || knocked === 1 : knocked > 0.7;
    if (down && !this.fell) {
      this.fell = true;
      const pool = poolAt(run, x);
      if (pool) {
        water.splash(x, run.time, 2);
        this.drops(x, waterLevel(pool, row) - 3, 46, 26, 420);
      } else this.dust(x, row, 60, 18, 190);
    }
    if (ending === 'drowned' && run.sincePassed > 0.3 && !this.surfaced) {
      this.surfaced = true;
      water.splash(x + 20, run.time, 0.8);
      this.drops(x, row(x), 60, 9, 170);
    }
  }

  private wade(row: Row, seconds: number, phase: number): void {
    const { run, water } = this;
    if (run.move !== 'wade') {
      this.splashedStep = 1;
      if (run.time < this.wetUntil && Math.random() < seconds * 26) {
        this.drops(run.x, row(run.x) - run.lift - 22, 20, 1, 50);
      }
      return;
    }
    this.wetUntil = run.time + 1;
    const step = Math.floor(phase * 2);
    if (step === this.splashedStep) return;
    this.splashedStep = step;
    const foot = run.x + 26;
    const pool = poolAt(run, foot);
    if (!pool || floorAt(pool, foot, row) <= waterLevel(pool, row) + 6) return;
    const force = water.still ? 1.25 : 0.8;
    water.splash(foot, run.time, force);
    this.drops(foot, waterLevel(pool, row) - 3, 22, Math.round(9 * force), 250 * force);
  }

  private kickUpDust(row: Row, seconds: number): void {
    const { x, move, lift, sinceStumble, boulderX } = this.run;
    const sole = (): number => row(x) - lift;
    const often = (perSecond: number): boolean => Math.random() < seconds * perSecond;
    if (move === 'trip' && sinceStumble > 0.2 && sinceStumble < 0.42 && often(45)) {
      this.dust(x + 42, row, 16, 2, 110);
    }
    if (move !== 'push' && often(40)) this.dust(boulderX, row, 90, 2, 90);
    if (move === 'slide' && often(60)) this.dust(x + 24, sole, 40, 2, 130);
    if (move === 'slip' && often(26)) this.dust(x + 10, sole, 40, 1, 80);
    if (move === 'run' && often(14)) this.dust(x - 20, sole, 20, 1, 70);
  }

  private dust(x: number, row: Row, spread: number, count: number, force: number): void {
    this.particles.burst('dust', x, row(x) - 3, spread, count, force);
  }

  private drops(x: number, y: number, spread: number, count: number, force: number): void {
    const push = this.fell ? 0 : this.run.speed * 0.45;
    this.particles.burst('drop', x, y, spread, count, force, push);
  }
}
