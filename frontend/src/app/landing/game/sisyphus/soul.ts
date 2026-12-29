import { drawSisyphus } from './figure';
import { Row } from './hill';
import { soulPose } from './poses';
import { Run } from './run';
import { smooth } from './maths';
import { Context, LIGHT, circle, light } from './sketch';

const SOUL_DELAY = 0.7;
const SOUL_SECONDS = 3;

export function drawSoul(context: Context, run: Run, row: Row, drift: number): void {
  const time = run.sincePassed - SOUL_DELAY;
  if (run.ending === 'taken' || time <= 0 || time >= SOUL_SECONDS) return;
  const waking = Math.min(1, time / 0.7);
  const upright = smooth(waking);
  const climb = time / SOUL_SECONDS;
  const x = run.bodyX - drift * climb ** 0.6 + Math.sin(time * 2.6) * 11 * upright;
  const y = row(run.bodyX) - 8 - 40 * upright - 250 * climb ** 1.5;
  const alpha = Math.min(1, time / 0.35) * Math.min(1, (1 - climb) / 0.4) * 0.85;

  context.save();
  context.globalAlpha = alpha;
  const glow = context.createRadialGradient(x, y - 62, 6, x, y - 62, 105);
  glow.addColorStop(0, `rgb(244 244 242 / ${0.34 * upright})`);
  glow.addColorStop(1, light(0));
  context.fillStyle = glow;
  context.fill(circle(x, y - 62, 105));

  context.translate(x, y);
  context.rotate((upright - 1) * (run.ending === 'felled' ? 1.45 : -1.45));
  context.scale(0.72 + 0.23 * upright, 0.72 + 0.23 * upright);
  wings(context, time, upright);
  drawSisyphus(context, soulPose(time), {
    x: 0,
    y: 0,
    facing: 1,
    tilt: 0,
    spin: 0,
    soul: true,
  });
  context.strokeStyle = LIGHT;
  context.lineWidth = 3.2;
  context.beginPath();
  context.ellipse(-3, -147 - Math.sin(time * 3.2) * 2, 14, 4.6, -0.12, 0, Math.PI * 2);
  context.stroke();
  context.restore();
}

function wings(context: Context, time: number, spread: number): void {
  const flap = Math.sin(time * 11) * 0.28;
  context.strokeStyle = LIGHT;
  context.fillStyle = light(0.35);
  context.lineWidth = 2.4;
  for (const side of [-1, 1]) {
    context.save();
    context.translate(-2 + side * 5, -90);
    context.scale(side * spread, 1);
    context.rotate(-flap);
    const wing = new Path2D();
    wing.moveTo(0, 0);
    wing.bezierCurveTo(12, -30, 40, -36, 56, -26);
    wing.quadraticCurveTo(52, -14, 42, -11);
    wing.quadraticCurveTo(40, 0, 29, 2);
    wing.quadraticCurveTo(24, 11, 12, 9);
    wing.closePath();
    context.fill(wing);
    context.stroke(wing);
    context.restore();
  }
}
