import { Pair, curve, mix } from './maths';
import { Context, LIGHT, circle, light, strokeLines } from './sketch';

const SCALES = '#0b0b0b';
const SCALES_LIGHT = '#4a4a48';
const SHINE = '#a3a39f';
const BELLY = '#262625';
const BELLY_LINE = light(0.7);
const MOUTH = '#3a3a39';
const EDGE = 1.5;
const NECK_STEPS = 30;

export interface SnakeMood {
  time: number;
  alert: number;
  strike: number;
  fear: number;
}

const CALM_NECK: readonly Pair[] = [
  [-6, -25],
  [13, -30],
  [21, -46],
  [9, -63],
  [1, -79],
  [-10, -92],
];

const STRIKING_NECK: readonly Pair[] = [
  [-6, -25],
  [2, -36],
  [6, -54],
  [20, -62],
  [38, -55],
  [54, -44],
];

const AFRAID_NECK: readonly Pair[] = [
  [-6, -25],
  [16, -28],
  [33, -38],
  [36, -54],
  [28, -66],
  [17, -71],
];

function toward(from: readonly Pair[], to: readonly Pair[], t: number): Pair[] {
  return from.map(([x, y], i) => [mix(x, to[i][0], t), mix(y, to[i][1], t)]);
}

function through(points: readonly Pair[], share: number): Pair {
  const at = Math.min(0.9999, Math.max(0, share)) * (points.length - 1);
  const i = Math.floor(at);
  const point = (n: number): Pair => points[Math.min(points.length - 1, Math.max(0, n))];
  const [a, b, c, d] = [point(i - 1), point(i), point(i + 1), point(i + 2)];
  const t = at - i;
  return [curve(a[0], b[0], c[0], d[0], t), curve(a[1], b[1], c[1], d[1], t)];
}

interface Slice {
  middle: Pair;
  normal: Pair;
  half: number;
}

function slices(points: readonly Pair[], steps: number, thickness: (t: number) => number): Slice[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const [ax, ay] = through(points, t - 0.01);
    const [bx, by] = through(points, t + 0.01);
    const length = Math.hypot(bx - ax, by - ay) || 1;
    return {
      middle: through(points, t),
      normal: [(by - ay) / length, -(bx - ax) / length],
      half: thickness(t),
    };
  });
}

function beside({ middle, normal, half }: Slice, side: number): Pair {
  return [middle[0] + normal[0] * half * side, middle[1] + normal[1] * half * side];
}

function ribbon(parts: readonly Slice[], from: number, to: number): Path2D {
  const path = new Path2D();
  for (const part of parts) path.lineTo(...beside(part, from));
  for (const part of [...parts].reverse()) path.lineTo(...beside(part, to));
  path.closePath();
  return path;
}

function edged(context: Context, path: Path2D, fill: string | CanvasGradient): void {
  context.strokeStyle = LIGHT;
  context.lineWidth = EDGE * 2;
  context.stroke(path);
  context.fillStyle = fill;
  context.fill(path);
}

function diamond(context: Context, [x, y]: Pair, angle: number, size: number): void {
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.beginPath();
  context.moveTo(-size * 1.35, 0);
  context.lineTo(0, -size);
  context.lineTo(size * 1.35, 0);
  context.lineTo(0, size);
  context.closePath();
  context.fillStyle = LIGHT;
  context.fill();
  context.restore();
}

function coil(
  context: Context,
  [x, y]: Pair,
  [width, height]: Pair,
  thickness: number,
  front: boolean,
): void {
  const arc = (lift: number): Path2D => {
    const path = new Path2D();
    path.ellipse(x, y - lift, width, height, 0, 0, Math.PI * (front ? 1 : 2));
    return path;
  };
  context.strokeStyle = LIGHT;
  context.lineWidth = thickness + EDGE * 2;
  context.stroke(arc(0));
  context.strokeStyle = SCALES;
  context.lineWidth = thickness;
  context.stroke(arc(0));
  context.strokeStyle = SHINE;
  context.lineWidth = thickness * 0.12;
  context.globalAlpha = 0.75;
  context.stroke(arc(thickness * 0.3));
  context.globalAlpha = 1;
  const marks = Math.round(width / 7);
  for (let i = 0; i < marks; i++) {
    const angle = Math.PI * mix(0.12, 0.88, i / (marks - 1));
    const at: Pair = [x + Math.cos(angle) * width, y + Math.sin(angle) * height];
    diamond(context, at, Math.cos(angle) * -0.3, thickness * 0.2);
  }
}

function tail(context: Context, time: number, fear: number): void {
  const flick = Math.sin(time * mix(3, 34, fear)) * mix(3, 2, fear);
  const parts = slices(
    [
      [22, -8],
      [40, -6],
      [53, -8],
      [63, -17 + flick],
      [61, -27 + flick * 1.6],
    ],
    18,
    (t) => mix(4.6, 0.6, t),
  );
  edged(context, ribbon(parts, -1, 1), SCALES);
  for (const i of [7, 11]) diamond(context, parts[i].middle, 0, parts[i].half * 0.5);
}

function neck(context: Context, points: readonly Pair[], hood: number): void {
  const parts = slices(points, NECK_STEPS, (t) => {
    const flare = Math.exp(-(((t - 0.76) / 0.13) ** 2));
    return mix(5.2, 3.9, t) + flare * hood * 8.5;
  });
  const shade = context.createLinearGradient(-18, 0, 34, 0);
  shade.addColorStop(0, SCALES_LIGHT);
  shade.addColorStop(0.55, SCALES);
  edged(context, ribbon(parts, -1, 1), shade);

  context.fillStyle = BELLY;
  context.fill(ribbon(parts.slice(5), 0.92, 0.12));
  context.strokeStyle = BELLY_LINE;
  context.lineWidth = 1.1;
  strokeLines(
    context,
    parts
      .filter((_, i) => i > 6 && i % 2 === 0)
      .map((part) => [beside(part, 0.9), beside(part, 0.14)]),
  );
  for (const i of [8, 12, 16, 20, 24]) {
    const { half, normal } = parts[i];
    const angle = Math.atan2(normal[0], -normal[1]);
    diamond(context, beside(parts[i], -0.42), angle, Math.min(2.6, half * 0.3));
  }
}

function fang(context: Context, x: number, length: number): void {
  context.beginPath();
  context.moveTo(x - 1.9, 0);
  context.lineTo(x + 1.9, 0);
  context.quadraticCurveTo(x + 2, length * 0.6, x + 3.4, length);
  context.quadraticCurveTo(x - 1.4, length * 0.7, x - 1.9, 0);
  context.fillStyle = LIGHT;
  context.fill();
}

function head(context: Context, [x, y]: Pair, mood: SnakeMood): void {
  const { time, alert, strike, fear } = mood;
  const open = Math.max(Math.min(1, strike * 1.8), alert * 0.5 * (1 - fear));
  context.save();
  context.translate(x, y);
  context.scale(strike > 0.05 ? -1 : 1, 1);
  context.rotate(strike * -0.2 + fear * 0.12);

  if (!fear && strike < 0.05 && Math.sin(time * 5) > -0.2) {
    const flutter = Math.sin(time * 38) * 2;
    context.strokeStyle = LIGHT;
    context.lineWidth = 1.5;
    strokeLines(context, [
      [
        [-14, 4],
        [-31, 6 + flutter * 0.4],
        [-39, 2 + flutter],
      ],
      [
        [-31, 6 + flutter * 0.4],
        [-39, 10 + flutter],
      ],
    ]);
  }

  context.save();
  context.translate(4, 2);
  context.rotate(open * -0.72);
  const jaw = new Path2D();
  jaw.moveTo(4, -3);
  jaw.lineTo(-23, -0.5);
  jaw.lineTo(-20, 2.6);
  jaw.lineTo(-4, 5.4);
  jaw.lineTo(5, 3);
  jaw.closePath();
  edged(context, jaw, open ? MOUTH : SCALES);
  context.restore();

  context.save();
  context.rotate(open * 0.32);
  if (open > 0.05) {
    fang(context, -20, mix(3, 12, open));
    fang(context, -14.5, mix(2, 9, open));
  }
  const skull = new Path2D();
  skull.moveTo(9, 3);
  skull.lineTo(14, -4);
  skull.lineTo(6, -9.5);
  skull.lineTo(-6, -10.5);
  skull.lineTo(-17, -6);
  skull.lineTo(-27, -1.6);
  skull.lineTo(-25, 2);
  skull.lineTo(-10, 1.4);
  skull.closePath();
  const shade = context.createLinearGradient(0, -11, 0, 3);
  shade.addColorStop(0, SCALES_LIGHT);
  shade.addColorStop(0.7, SCALES);
  edged(context, skull, shade);

  context.fillStyle = LIGHT;
  if (fear > 0.4) {
    context.fill(circle(-7, -4.4, 3.9));
    context.fillStyle = SCALES;
    context.fill(circle(-7.4, -4.4, 1.3));
  } else {
    context.beginPath();
    context.moveTo(-13.5, -3);
    context.lineTo(-1.5, -8);
    context.quadraticCurveTo(-2.5, -1.8, -13.5, -3);
    context.fill();
    context.fillStyle = SCALES;
    context.beginPath();
    context.ellipse(-6.2, -4.3, 0.9, 2.3, 0.15, 0, Math.PI * 2);
    context.fill();
  }
  context.fillStyle = SHINE;
  context.fill(circle(-22, -1.4, 0.8));
  context.restore();
  context.restore();
}

export function drawSnake(context: Context, mood: SnakeMood): void {
  const { time, alert, strike, fear } = mood;
  const sway = (Math.sin(time * 2.6) * 5 * (1 - strike) + strike * 2) * (1 - fear);
  const shiver = Math.sin(time * 52) * 1.8 * fear;
  const pose = toward(toward(CALM_NECK, AFRAID_NECK, fear), STRIKING_NECK, strike);
  const points = pose.map(([x, y], i): Pair => {
    const height = (i / (pose.length - 1)) ** 1.5;
    return [x + (sway + shiver) * height, y + Math.sin(time * 2.6 + i) * 1.1 * height];
  });

  tail(context, time, fear);
  coil(context, [2, -8], [32, 4], 10, false);
  coil(context, [3, -17.5], [24, 3.4], 9.5, false);
  coil(context, [4, -26.5], [15, 2.6], 8.5, false);
  neck(context, points, (0.35 + alert * 0.65) * (1 - fear * 0.95) * (1 - strike * 0.5));
  coil(context, [4, -26.5], [15, 2.6], 8.5, true);
  head(context, points[points.length - 1], mood);
}

export function drawFlatSnake(context: Context): void {
  context.strokeStyle = LIGHT;
  context.lineWidth = 2;
  strokeLines(context, [
    [
      [-58, -6],
      [-72, -4],
      [-80, -7],
    ],
    [
      [-72, -4],
      [-80, -2],
    ],
  ]);
  const parts = slices(
    [
      [-24, -6],
      [2, -8],
      [22, -5],
      [46, -7],
      [66, -5],
      [84, -6],
    ],
    30,
    (t) => mix(5, 0.8, t ** 2),
  );
  edged(context, ribbon(parts, -1, 1), SCALES);
  for (const i of [5, 9, 13, 17, 21]) {
    diamond(context, parts[i].middle, 0, parts[i].half * 0.55);
  }
  const face = new Path2D();
  face.ellipse(-38, -7, 21, 7.5, 0, 0, Math.PI * 2);
  edged(context, face, SCALES);
  context.strokeStyle = LIGHT;
  context.lineWidth = 2;
  strokeLines(context, [
    [
      [-46, -12],
      [-38, -5],
    ],
    [
      [-38, -12],
      [-46, -5],
    ],
  ]);
}
