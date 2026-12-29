import { boulderCenter, edgeAt } from './boulder';
import { drawTaken } from './bats';
import { Emote, drawEmote } from './emote';
import { FIGURE_SCALE, Placement, Pose, blendPoses, drawSisyphus } from './figure';
import { Row, slopeAt } from './hill';
import { Point, mix, smooth } from './maths';
import { Obstacle } from './obstacles';
import { handSlide, poseFor, strideFor } from './poses';
import { BOULDER_RADIUS, Move, Run } from './run';
import { Context } from './sketch';
import { floorAt, poolAt, waterLevel } from './water';

const BLEND_SECONDS = 0.1;
const FLIP_SECONDS = 0.5;
const TURN_SECONDS = 0.22;
const FALL_SECONDS = 0.14;
const HAND_HEIGHT = 72;
const FACING_BOULDER: Move[] = ['push', 'slip'];

function turnedBy(progress: number): number {
  const side = Math.sin((progress - 0.5) * Math.PI);
  return Math.max(0.45, Math.abs(side)) * (side < 0 ? -1 : 1);
}

export class Runner {
  phase = 0;
  private move: Move;
  private movedAt: number;
  private walkedTo: number;
  private landings: number;
  private hops: number;
  private landedAt = -1;
  private pose?: Pose;
  private previousPose?: Pose;
  private turning = false;
  private emote: Emote | null = null;
  private emoteSince = 0;

  constructor(
    private readonly context: Context,
    private readonly run: Run,
    private readonly calm: boolean,
  ) {
    this.move = run.move;
    this.movedAt = run.time;
    this.walkedTo = run.x;
    this.landings = run.landings;
    this.hops = run.hops;
  }

  draw(row: Row, ahead: number): void {
    const { context, run, calm } = this;
    this.followMove();
    const { move } = run;
    const x = run.bodyX;
    const pool = poolAt(run, x);
    const time = run.time - this.movedAt;
    const pose = this.currentPose(pool, time);
    this.pose = pose;
    if (run.ending === 'taken') {
      drawTaken(context, run, row, pose, calm, ahead);
      return;
    }

    const sunk =
      pool && run.lift === 0
        ? Math.min(floorAt(pool, x, row), floorAt(pool, x + 26, row)) - 4 - row(x)
        : 0;
    const airborne = move === 'jump' || move === 'flip';
    const turning = this.turning ? Math.min(1, time / TURN_SECONDS) : 1;
    const placement: Placement = {
      x,
      y: row(x) - run.lift + sunk,
      facing: FACING_BOULDER.includes(move) ? -1 : turnedBy(turning),
      tilt: Math.atan(-slopeAt(x)) * (airborne ? 0.4 : 1),
      spin: move === 'flip' ? Math.min(1, run.sinceJump / FLIP_SECONDS) * Math.PI * 2 : 0,
    };
    if (move === 'push') placement.grip = this.grip(row, placement.tilt);
    if (move === 'wade' && pool) {
      const rise = floorAt(pool, run.x + 14, row) - floorAt(pool, run.x - 14, row);
      placement.tilt = Math.max(0, Math.atan(rise / 28) * 0.4);
    }
    if (run.ending === 'drowned' && run.crash) this.drown(run.crash, row, placement);
    else if (run.crash) placement.squash = this.squashed();
    drawSisyphus(context, pose, placement);
    this.showEmote(placement);
  }

  private followMove(): void {
    const { run } = this;
    const { move } = run;
    if (move !== this.move || run.hops !== this.hops) {
      this.previousPose = this.pose;
      this.turning = this.move === 'slip';
      this.move = move;
      this.movedAt = run.time;
      this.hops = run.hops;
      if (move === 'trip') this.phase = 0.86;
      if (move === 'wade') this.phase = 0.9;
    }
    if (run.landings !== this.landings) this.landedAt = run.time;
    this.landings = run.landings;
    this.phase += Math.max(0, run.x - this.walkedTo) / strideFor(move, run.speed);
    this.walkedTo = run.x;
    if (move === 'jump' || move === 'flip') this.phase = 0.95;
  }

  private currentPose(pool: Obstacle | undefined, time: number): Pose {
    const { run, move, previousPose } = this;
    const target = poseFor(move, {
      distance: run.x,
      phase: this.phase,
      speed: run.speed,
      time,
      sinceLanding: this.landedAt < 0 ? 1 : run.time - this.landedAt,
      progress: pool ? (run.x - pool.x) / pool.width + 0.5 : 1,
      fall: run.ending && {
        ending: run.ending,
        knocked: run.knocked,
        sinceCrash: run.sinceCrash,
        sincePassed: run.sincePassed,
      },
    });
    const seconds = move === 'fallen' ? FALL_SECONDS : this.turning ? TURN_SECONDS : BLEND_SECONDS;
    if (!previousPose || time >= seconds) return target;
    return blendPoses(previousPose, target, smooth(time / seconds));
  }

  private drown(pool: Obstacle, row: Row, placement: Placement): void {
    const { run } = this;
    const time = run.sincePassed;
    const surfacing = smooth(time / 0.75);
    const bob = this.calm
      ? 0
      : surfacing * Math.sin(time * 2.6) * (1.6 + 5 * Math.exp(-time * 1.8));
    const afloat = waterLevel(pool, row) + mix(9, -5, surfacing) + bob;
    const under = smooth(run.knocked);
    placement.y = mix(placement.y, afloat, under);
    placement.tilt = mix(placement.tilt, bob * 0.012, under);
    placement.x += surfacing * Math.sin(time * 0.9) * 5;
  }

  private squashed(): number {
    const { sincePassed: time, boulderX, bodyX } = this.run;
    if (time > 0) {
      const wobble = this.calm ? 1 : Math.cos(time * 21);
      return 1 - 0.55 * Math.exp(-time * 6) * wobble;
    }
    return 1 - 0.55 * smooth((boulderX - bodyX + 55) / 45);
  }

  private grip(row: Row, tilt: number): Point {
    const { x, time, boulderX } = this.run;
    const height = HAND_HEIGHT - handSlide(time - this.movedAt);
    const above = row(x) - height - boulderCenter(boulderX, row);
    let reach = BOULDER_RADIUS;
    for (let i = 0; i < 3; i++) {
      const edge = BOULDER_RADIUS * edgeAt(Math.atan2(above, reach) - boulderX / BOULDER_RADIUS);
      reach = Math.sqrt(Math.max(0, edge ** 2 - above ** 2));
    }
    const dx = boulderX + reach + 5 - x;
    return {
      x: -(dx * Math.cos(tilt) - height * Math.sin(tilt)) / FIGURE_SCALE,
      y: (-height * Math.cos(tilt) - dx * Math.sin(tilt)) / FIGURE_SCALE,
    };
  }

  private showEmote({ x, y }: Placement): void {
    const { emote, time } = this.run;
    if (emote !== this.emote) {
      this.emote = emote;
      this.emoteSince = time;
    }
    if (emote) drawEmote(this.context, emote, x + 10, y - 142, time - this.emoteSince);
  }
}
