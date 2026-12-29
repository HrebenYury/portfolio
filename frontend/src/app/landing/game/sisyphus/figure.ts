import { Point, mix } from './maths';
import { Context, DARK, LIGHT } from './sketch';

export const FIGURE_SCALE = 0.48;
export const LEG = 60;
const ARM = 45;
const TORSO = 80;
const NECK = 37;
const HEAD_RADIUS = 25;
const FOOT = 13;
export const THICKNESS = 18;
const OUTLINE = 9;

export type Limb = readonly [number, number];

export interface Pose {
  torso: number;
  head: number;
  arms: readonly [Limb, Limb];
  legs: readonly [Limb, Limb];
  rise: number;
  twist?: number;
}

export interface Placement {
  x: number;
  y: number;
  facing: number;
  tilt: number;
  spin: number;
  size?: number;
  squash?: number;
  grip?: Point;
  soul?: boolean;
}

function turn(from: number, to: number, t: number): number {
  const difference = ((((to - from + 180) % 360) + 360) % 360) - 180;
  return from + difference * t;
}

export function blendPoses(from: Pose, to: Pose, t: number): Pose {
  const limb = (a: Limb, b: Limb): Limb => [turn(a[0], b[0], t), turn(a[1], b[1], t)];
  return {
    torso: turn(from.torso, to.torso, t),
    head: turn(from.head, to.head, t),
    arms: [limb(from.arms[0], to.arms[0]), limb(from.arms[1], to.arms[1])],
    legs: [limb(from.legs[0], to.legs[0]), limb(from.legs[1], to.legs[1])],
    rise: mix(from.rise, to.rise, t),
    twist: mix(from.twist ?? 0, to.twist ?? 0, t),
  };
}

function step({ x, y }: Point, angle: number, length: number): Point {
  const radians = (angle * Math.PI) / 180;
  return { x: x + Math.sin(radians) * length, y: y + Math.cos(radians) * length };
}

function reachFor(from: Point, target: Point): [Point, Point] {
  const dx = target.x - from.x;
  const dy = target.y - from.y;
  const distance = Math.hypot(dx, dy) || 1;
  const reach = Math.min(distance, ARM * 2 - 1);
  const bend = Math.sqrt(ARM * ARM - (reach * reach) / 4);
  const hand = { x: from.x + (dx / distance) * reach, y: from.y + (dy / distance) * reach };
  const elbow = {
    x: (from.x + hand.x) / 2 - (dy / distance) * bend,
    y: (from.y + hand.y) / 2 + (dx / distance) * bend,
  };
  return [elbow, hand];
}

export function skeleton(pose: Pose) {
  const hip = { x: 0, y: 0 };
  const legs = pose.legs.map(([thigh, shin]) => {
    const knee = step(hip, thigh, LEG);
    const ankle = step(knee, shin, LEG);
    return [hip, knee, ankle, step(ankle, Math.max(shin + 84, -20), FOOT)];
  });
  const shoulder = step(hip, 180 - pose.torso, TORSO);
  const head = step(shoulder, 180 - pose.torso - pose.head, NECK);
  const back = step(step(hip, 180 - pose.torso, TORSO / 2), 90 - pose.torso, -5);
  const arms = pose.arms.map(([upper, lower], i) => {
    const turned = step(shoulder, 90 - pose.torso, (pose.twist ?? 0) * (i ? 1 : -1));
    const elbow = step(turned, upper, ARM);
    return [shoulder, turned, elbow, step(elbow, lower, ARM)];
  });
  const lowest = Math.max(
    ...legs.flat().map((point) => point.y),
    shoulder.y,
    head.y + HEAD_RADIUS - THICKNESS / 2,
    ...arms.flat().map((point) => point.y),
  );
  return { hip, legs, shoulder, head, back, arms, lowest };
}

export function drawSisyphus(context: Context, pose: Pose, placement: Placement): void {
  const { x, y, facing, tilt, spin, size = 1, squash = 1, grip, soul } = placement;
  const ink = soul ? LIGHT : DARK;
  const { hip, legs, shoulder, head, back, arms: freeArms, lowest } = skeleton(pose);
  const drop = -lowest - THICKNESS / 2 - pose.rise;
  const arms = grip
    ? [0, -20].map((offset) => [
        shoulder,
        ...reachFor(shoulder, { x: grip.x, y: grip.y - drop + offset }),
      ])
    : freeArms;

  const limbs = new Path2D();
  for (const limb of [...legs, ...arms]) {
    limb.forEach((point, i) =>
      i ? limbs.lineTo(point.x, point.y) : limbs.moveTo(point.x, point.y),
    );
  }
  limbs.moveTo(hip.x, hip.y);
  limbs.quadraticCurveTo(back.x, back.y, shoulder.x, shoulder.y);
  const skull = new Path2D();
  skull.arc(head.x, head.y, HEAD_RADIUS, 0, Math.PI * 2);

  context.save();
  context.translate(x, y);
  context.rotate(tilt);
  context.scale(FIGURE_SCALE * facing * size, FIGURE_SCALE * size * squash);
  context.translate(0, drop);
  if (spin) {
    context.translate(24, -34);
    context.rotate(spin);
    context.translate(-24, 34);
  }
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.strokeStyle = LIGHT;
  context.lineWidth = THICKNESS + OUTLINE;
  context.stroke(limbs);
  context.lineWidth = OUTLINE;
  context.stroke(skull);
  context.strokeStyle = ink;
  context.lineWidth = THICKNESS;
  context.stroke(limbs);
  context.fillStyle = ink;
  context.fill(skull);
  context.restore();
}
