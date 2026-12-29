import { Emote } from './emote';
import { clamp } from './maths';
import { Course, Obstacle, ObstacleKind, topOf } from './obstacles';

export const BOULDER_RADIUS = 118;

export type Move =
  'push' | 'slip' | 'run' | 'jump' | 'flip' | 'slide' | 'trip' | 'wade' | 'bitten' | 'fallen';

export type Ending = 'crushed' | 'felled' | 'drowned' | 'taken';

export const UNITS_PER_METER = 60;
const START_SPEED = 390;
const TOP_SPEED = 760;
const ACCELERATION = 4.5;
const FIRST_OBSTACLE = 950;

const SLIP_AT = 0.75;
const RUN_AT = 1.4;
const PUSH_SPEED = 46;
const ESCAPE_SPEED = 260;
const ROLL_SPEED = 190;

const STRIKE_REACH = 100;
const KNOCK_DISTANCE = 55;
const SWEEP_DISTANCE = 140;
const PASSED_REACH = 60;
const MIN_CRUSH_SPEED = 430;
const TAKEN_SECONDS = 1.4;

const TOUCHING_GAP = 178;
const NEAR_GAP = 192;
const FAR_GAP = 350;
const DANGER_SECONDS = 10;

interface Stumble {
  move: Move;
  seconds: number;
}

const STUMBLES: Partial<Record<ObstacleKind, Stumble>> = {
  stone: { move: 'trip', seconds: 0.76 },
  pool: { move: 'wade', seconds: 0.3 },
  snake: { move: 'bitten', seconds: 0.7 },
};

const JUMP_VELOCITY = 760;
const SECOND_JUMP_VELOCITY = 640;
const GRAVITY = 2300;
const DROP_GRAVITY = 2.6;
const EARLY_JUMP_SECONDS = 0.12;
const HOP_OFF_VELOCITY = 260;
const STOMP_VELOCITY = 430;
const STOMP_FROM = 0.3;
const MOUNT_FROM = 0.4;
const CRAG_MOUNT_FROM = 0.6;

const STANDING_HEIGHT = 122;
const DUCKING_HEIGHT = 66;

export class Run {
  x = 0;
  speed = 0;
  lift = 0;
  crouch = 0;
  jumps = 0;
  landings = 0;
  hops = 0;
  sinceJump = 0;
  time = 0;
  gap = TOUCHING_GAP;
  boulderX = -TOUCHING_GAP;
  danger = 0;
  stumble: Obstacle | null = null;
  sinceStumble = 0;
  crash: Obstacle | null = null;
  caught = false;
  sinceCrash = 0;
  sincePassed = 0;
  course: Course;

  private perch: Obstacle | null = null;
  private pace: number;
  private velocity = 0;
  private ducking = false;
  private pushedAgo = Infinity;
  private stumbleLeft = 0;

  constructor(
    public ahead: number,
    private introTime = 0,
    random: () => number = Math.random,
  ) {
    this.pace = Math.min(START_SPEED, ahead / 1.7);
    this.course = new Course(FIRST_OBSTACLE, random);
  }

  get ending(): Ending | null {
    if (!this.crash) return null;
    if (this.caught) return this.crash.kind === 'pool' ? 'drowned' : 'crushed';
    return this.crash.kind === 'bats' ? 'taken' : 'felled';
  }

  get knocked(): number {
    return this.struckWithin(KNOCK_DISTANCE);
  }

  get bodyX(): number {
    switch (this.ending) {
      case 'crushed':
        return this.x + 34 * this.knocked;
      case 'felled':
        return this.x - 44 * Math.min(1, Math.max(this.sinceCrash / 0.38, this.knocked));
      case 'drowned': {
        const swept = 1 - (1 - this.struckWithin(SWEEP_DISTANCE)) ** 2;
        return this.x + ((this.crash?.x ?? this.x) - this.x) * swept;
      }
      default:
        return this.x;
    }
  }

  get settled(): boolean {
    return this.ending === 'taken' ? this.sinceCrash > TAKEN_SECONDS : this.sincePassed > 0.2;
  }

  private struckWithin(distance: number): number {
    if (!this.crash) return 0;
    return clamp((this.boulderX - this.x + STRIKE_REACH) / distance);
  }

  get emote(): Emote | null {
    if (this.crash) return null;
    if (this.introTime < SLIP_AT) return this.introTime > 0.12 ? 'strain' : null;
    if (this.introTime < RUN_AT) return 'breaking';
    return null;
  }

  get meters(): number {
    return Math.max(0, Math.floor(this.x / UNITS_PER_METER));
  }

  private get grounded(): boolean {
    return this.lift === 0 || this.perch !== null;
  }

  get move(): Move {
    if (this.crash) return 'fallen';
    if (this.introTime < SLIP_AT) return 'push';
    if (this.introTime < RUN_AT) return 'slip';
    if (!this.grounded) return this.jumps > 1 ? 'flip' : 'jump';
    if (this.stumble) return STUMBLES[this.stumble.kind]?.move ?? 'trip';
    return this.ducking ? 'slide' : 'run';
  }

  jump(): void {
    if (this.introTime >= RUN_AT) this.pushedAgo = 0;
  }

  duck(down: boolean): void {
    this.ducking = down;
  }

  update(seconds: number): void {
    this.time += seconds;
    if (this.crash) this.fall(seconds);
    else if (this.introTime < RUN_AT) this.playIntro(seconds);
    else this.flee(seconds);
    this.breakObstacles();
  }

  private playIntro(seconds: number): void {
    this.introTime += seconds;
    if (this.introTime < SLIP_AT) {
      this.x -= PUSH_SPEED * (1 - this.introTime / SLIP_AT) * seconds;
      this.boulderX = this.x - this.gap;
      return;
    }
    const t = Math.min(1, (this.introTime - SLIP_AT) / (RUN_AT - SLIP_AT));
    this.speed = ESCAPE_SPEED * Math.max(0, (t - 0.3) / 0.7);
    this.x += this.speed * seconds;
    this.boulderX += ROLL_SPEED * t ** 1.5 * seconds;
    this.gap = this.x - this.boulderX;
  }

  private flee(seconds: number): void {
    const top = Math.min(TOP_SPEED, this.ahead / 1.4);
    this.pace = Math.min(top, this.pace + ACCELERATION * seconds);
    this.danger = Math.max(0, this.danger - seconds);
    if (this.lift === 0) {
      this.stumbleLeft -= seconds;
      this.sinceStumble += seconds;
    }
    if (this.stumbleLeft <= 0 && !this.inPool(this.stumble)) this.stumble = null;

    this.speed += (this.pace - this.speed) * Math.min(1, seconds * 9);
    this.x += this.speed * seconds;

    const gapChange = ((this.danger ? NEAR_GAP : FAR_GAP) - this.gap) * Math.min(1, seconds * 2.6);
    this.gap += Math.min(gapChange, this.speed * seconds * 0.6);
    this.boulderX = this.x - this.gap;

    this.hop(seconds);
    const crouched = this.ducking && this.grounded ? 1 : 0;
    this.crouch += (crouched - this.crouch) * Math.min(1, seconds * 24);

    this.course.forget(this.x - 1100);
    this.course.extend(this.x + this.ahead + 250, this.pace, UNITS_PER_METER);
    for (const obstacle of this.course.obstacles) {
      if (obstacle.touched) continue;
      if (this.mounts(obstacle)) this.mount(obstacle);
      else if (this.touches(obstacle)) this.meet(obstacle);
    }
  }

  private hop(seconds: number): void {
    this.pushedAgo += seconds;
    this.sinceJump += seconds;
    const ready = !this.stumble && (this.grounded || this.jumps < 2);
    if (ready && this.pushedAgo <= EARLY_JUMP_SECONDS) {
      const jumps = this.grounded ? 1 : 2;
      this.leap(jumps === 1 ? JUMP_VELOCITY : SECOND_JUMP_VELOCITY, jumps);
      this.pushedAgo = Infinity;
    }
    if (this.perch) {
      if (this.x < this.perch.x + this.perch.width * 0.3) {
        this.lift += (topOf(this.perch, this.x) - this.lift) * Math.min(1, seconds * 30);
        return;
      }
      this.leap(HOP_OFF_VELOCITY, 1);
    }
    if (this.lift === 0 && this.velocity <= 0) return;
    this.lift = Math.max(0, this.lift + this.velocity * seconds);
    this.velocity -= GRAVITY * (this.ducking ? DROP_GRAVITY : 1) * seconds;
    if (this.lift === 0) {
      this.velocity = 0;
      this.jumps = 0;
      this.landings++;
    }
  }

  private leap(velocity: number, jumps: number): void {
    this.perch = null;
    this.velocity = velocity;
    this.jumps = jumps;
    this.sinceJump = 0;
    this.hops++;
  }

  private mounts(rock: Obstacle): boolean {
    const { kind, x, width, height } = rock;
    if ((kind !== 'stone' && kind !== 'crag') || this.velocity >= 0) return false;
    if (Math.abs(x - this.x) > width * 0.3 + 10 || this.lift > topOf(rock, this.x)) return false;
    if (kind === 'stone') return this.lift > height * MOUNT_FROM;
    return this.jumps > 1 && this.lift > height * CRAG_MOUNT_FROM;
  }

  private mount(rock: Obstacle): void {
    rock.touched = true;
    this.perch = rock;
    this.velocity = 0;
    this.jumps = 0;
    this.landings++;
  }

  private touches(obstacle: Obstacle): boolean {
    const { kind, x, width, height } = obstacle;
    const distance = Math.abs(x - this.x);
    switch (kind) {
      case 'stone':
        return distance < width * 0.3 + 8 && this.lift < height * 0.7 && !this.above(obstacle);
      case 'crag':
        return distance < width * 0.3 + 10 && this.lift < height * 0.87 && !this.above(obstacle);
      case 'snake':
        return distance < 29 && this.lift < height * 0.68;
      case 'pool':
        return distance < width / 2 - 26 && this.lift < 3;
      case 'bats': {
        const top = this.lift + (this.crouch > 0.5 ? DUCKING_HEIGHT : STANDING_HEIGHT);
        return distance < width * 0.4 && top > height;
      }
    }
  }

  private above(rock: Obstacle): boolean {
    return this.velocity < 0 && this.lift > topOf(rock, this.x);
  }

  private inPool(obstacle: Obstacle | null): boolean {
    return obstacle?.kind === 'pool' && this.x < obstacle.x + obstacle.width / 2;
  }

  private meet(obstacle: Obstacle): void {
    obstacle.touched = true;
    if (
      obstacle.kind === 'snake' &&
      this.velocity < 0 &&
      this.lift > obstacle.height * STOMP_FROM
    ) {
      obstacle.stomped = true;
      this.leap(STOMP_VELOCITY, 1);
      return;
    }
    const deadly = obstacle.kind === 'crag' || obstacle.kind === 'bats';
    if (deadly || this.danger > 0) {
      this.crash = obstacle;
      this.perch = null;
      this.caught = !deadly;
      return;
    }
    this.stumble = obstacle;
    this.velocity = Math.min(0, this.velocity);
    this.sinceStumble = 0;
    this.stumbleLeft = STUMBLES[obstacle.kind]?.seconds ?? 0;
    this.danger = DANGER_SECONDS;
  }

  private fall(seconds: number): void {
    this.sinceCrash += seconds;
    if (this.boulderX > this.bodyX + PASSED_REACH) this.sincePassed += seconds;
    this.lift = Math.max(0, this.lift - 650 * seconds);
    this.boulderX += Math.max(this.speed, this.pace, MIN_CRUSH_SPEED) * seconds;
  }

  private breakObstacles(): void {
    const reach = this.boulderX + BOULDER_RADIUS * 0.62;
    for (const obstacle of this.course.obstacles) {
      if (obstacle.x < reach) obstacle.broken = true;
    }
  }
}
