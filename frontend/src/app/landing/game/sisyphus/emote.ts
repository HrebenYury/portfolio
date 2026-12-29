import { Context, circle, light } from './sketch';

export type Emote = 'strain' | 'breaking';

const RED = '#f0716f';
const RING_RADIUS = 21;
const EMOTE_SCALE = 1.2;
const POP_SECONDS = 0.22;

function pop(time: number): number {
  const t = Math.min(1, Math.max(0, time) / POP_SECONDS) - 1;
  return 1 + 2.7 * t * t * t + 1.7 * t * t;
}

function drawRing(context: Context): void {
  context.fillStyle = light(0.14);
  context.strokeStyle = light(0.6);
  context.lineWidth = 1.8;
  const ring = circle(0, 0, RING_RADIUS);
  context.fill(ring);
  context.stroke(ring);
}

function drawAnger(context: Context, size: number): void {
  context.strokeStyle = RED;
  context.lineWidth = size * 0.42;
  context.beginPath();
  for (const [sx, sy] of [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ]) {
    context.moveTo(sx * size * 0.38, sy * size);
    context.quadraticCurveTo(sx * size * 0.38, sy * size * 0.38, sx * size, sy * size * 0.38);
  }
  context.stroke();
}

export function drawEmote(
  context: Context,
  emote: Emote,
  x: number,
  y: number,
  time: number,
): void {
  const beat = 1 + Math.max(0, Math.sin(time * (emote === 'strain' ? 9 : 16))) * 0.14;
  context.save();
  context.translate(x, y);
  context.scale(EMOTE_SCALE, EMOTE_SCALE);
  context.lineCap = 'round';
  context.lineJoin = 'round';

  context.save();
  context.scale(pop(time), pop(time));
  drawRing(context);
  context.scale(beat, beat);
  drawAnger(context, 11);
  context.restore();

  if (emote === 'breaking') {
    for (const [dx, dy, size, delay] of [
      [40, 6, 9, 0.1],
      [25, -34, 7, 0.4],
    ]) {
      if (time < delay) continue;
      const scale = pop(time - delay) * (2.1 - beat);
      context.save();
      context.translate(dx, dy);
      context.scale(scale, scale);
      drawAnger(context, size);
      context.restore();
    }
  }
  context.restore();
}
