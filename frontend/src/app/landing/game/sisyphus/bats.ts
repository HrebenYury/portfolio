import { Pose, drawSisyphus } from './figure';
import { Row, slopeAt } from './hill';
import { Obstacle } from './obstacles';
import { Run } from './run';
import { Pair, clamp, mix, scatter, smooth } from './maths';
import { Context, circle, outline } from './sketch';

const ROWS = 6;
const IN_ROW = 4;
const EYES = '#f0716f';
const HOLDS: readonly Pair[] = [
  [-37, -139],
  [37, -139],
];

interface Bat {
  x: number;
  y: number;
  size: number;
  flap: number;
}

export function drawBats(context: Context, bats: Obstacle, run: Run, calm: boolean): void {
  for (let i = 0; i < ROWS * IN_ROW; i++) {
    drawBat(context, flying(bats, run, calm, i));
  }
}

export function drawTaken(
  context: Context,
  run: Run,
  row: Row,
  pose: Pose,
  calm: boolean,
  ahead: number,
): void {
  const { crash, sinceCrash: time } = run;
  if (!crash) return;
  const away = clamp((time - 0.6) / 3.6);
  const distance = smooth(away);
  if (away === 1) return;

  const size = mix(1, 0.1, distance ** 0.75);
  const sway = calm ? 0 : Math.sin(time * 3.1) * 9 * size * smooth(time / 0.8);
  const x = run.x + 6 + sway + distance * ahead * 0.56;
  const lifted = 205 * smooth((time - 0.06) / 0.52);
  const y = row(run.x) - run.lift - lifted + distance * 25 - sway * 0.4;
  const gathered = smooth(time / 0.32);
  const tilt = -Math.atan(slopeAt(crash.x));

  const swarm = Array.from({ length: ROWS * IN_ROW }, (_, i): Bat => {
    const from = flying(crash, run, calm, i);
    const hold = HOLDS[i];
    const around = run.time * (1.6 + scatter(i) * 1.4) + i * 2.4;
    const [dx, dy] = hold ?? [
      Math.sin(around) * (46 + scatter(i + 0.1) * 84),
      -168 - scatter(i + 0.8) * 46 + Math.cos(around * 1.3) * 9,
    ];
    return {
      x: mix(crash.x + from.x * Math.cos(tilt) - from.y * Math.sin(tilt), x + dx * size, gathered),
      y: mix(
        row(crash.x) + from.x * Math.sin(tilt) + from.y * Math.cos(tilt),
        y + dy * size,
        gathered,
      ),
      size: mix(from.size, (hold ? 0.72 : from.size * 0.62) * size, gathered),
      flap: Math.sin(run.time * (hold ? 24 : 17 + scatter(i) * 6) + i * 1.7),
    };
  });

  context.save();
  context.globalAlpha = 1 - smooth((away - 0.82) / 0.18);
  for (const one of swarm.slice(HOLDS.length)) drawBat(context, one);
  const slope = Math.atan(-slopeAt(run.x)) * (1 - gathered);
  drawSisyphus(context, pose, { x, y, facing: 1, tilt: slope, spin: 0, size });
  for (const one of swarm.slice(0, HOLDS.length)) drawBat(context, one);
  context.restore();
}

function flying({ x, height }: Obstacle, run: Run, calm: boolean, i: number): Bat {
  const coming = clamp((x - run.x - 420) / 420);
  const chased = Math.max(0, run.boulderX + 235 - x);
  const drift = calm ? 0 : 1;
  const level = Math.floor(i / IN_ROW);
  const place = (i % IN_ROW) - (IN_ROW - 1) / 2 + (level % 2 ? 0.25 : -0.25);
  const spread = 1 + coming * 0.7;
  const beat = run.time * (13 + scatter(i) * 5) * (chased ? 1.7 : 1) + i * 1.7;
  const atX =
    place * 46 * spread +
    (scatter(i + 0.6) - 0.5) * 34 +
    Math.sin(run.time * 3 + i * 2.1) * 5 * drift;
  const atY =
    -height -
    20 -
    level * 45 * spread -
    (level ? scatter(i + 0.2) - 0.3 : 0.3) * 42 -
    Math.sin(beat) * 3 * drift;

  const start = Math.max(0, chased - scatter(i + 0.3) * 45 - (atX + 80) * 0.3);
  const heading = (atX + 60) / 130 + (scatter(i + 0.9) - 0.5) * 1.5;
  const flight = start * (1.2 + scatter(i + 0.7) * 1.1);
  return {
    x: atX + flight * Math.sin(heading) * 1.15 + Math.sin(start * 0.05 + i) * start * 0.09,
    y: atY - flight * Math.max(0.55, Math.cos(heading)),
    size: 0.72 + scatter(i + 0.4) * 0.55,
    flap: Math.sin(beat),
  };
}

function drawBat(context: Context, { x, y, size, flap }: Bat): void {
  const tip = -flap * 15;
  context.save();
  context.translate(x, y);
  context.scale(size, size);
  const shape = new Path2D();
  shape.moveTo(-6, -15);
  shape.lineTo(-2, -9);
  shape.lineTo(2, -9);
  shape.lineTo(6, -15);
  shape.lineTo(8, -4);
  shape.quadraticCurveTo(18, -12 + tip * 0.8, 36, -6 + tip);
  shape.quadraticCurveTo(29, 0 + tip * 0.6, 28, 9 + tip * 0.5);
  shape.quadraticCurveTo(21, 2 + tip * 0.4, 16, 10 + tip * 0.2);
  shape.quadraticCurveTo(10, 5, 4, 12);
  shape.lineTo(0, 16);
  shape.lineTo(-4, 12);
  shape.quadraticCurveTo(-10, 5, -16, 10 + tip * 0.2);
  shape.quadraticCurveTo(-21, 2 + tip * 0.4, -28, 9 + tip * 0.5);
  shape.quadraticCurveTo(-29, 0 + tip * 0.6, -36, -6 + tip);
  shape.quadraticCurveTo(-18, -12 + tip * 0.8, -8, -4);
  shape.closePath();
  outline(context, shape, 1.3);
  context.fillStyle = EYES;
  context.fill(circle(-3, -3, 1.7));
  context.fill(circle(3, -3, 1.7));
  context.restore();
}
