import { Pair, mix, scatter, moved } from '../../maths';
import { DARK, circle, polygon, strokeLines, light, shade } from '../../sketch';
import { Brush } from '../brush';
import { temple } from '../details';
import { Place } from '../place';

export const troy: Place = {
  far(brush: Brush): void {
    const { context } = brush;
    brush.ridge(0.56, 58, 12, brush.far, 0.24);
    brush.once(0.42, (x) => {
      const base = brush.height * 0.66;
      for (const [dx, wide, tall] of [
        [-190, 90, 168],
        [-84, 110, 196],
        [44, 84, 176],
        [150, 96, 158],
      ]) {
        brush.block(x + dx, base - tall, wide, tall, brush.far, 0.34, 0.06);
        context.fillStyle = shade(0.5);
        for (let i = 0; i < 3; i++) {
          context.fillRect(x + dx + 14 + i * 26, base - tall + 16, 7, 12);
        }
      }
      temple(brush, x - 28, base - 194, 128, 56, 6);
      battlement(brush, x - 380, base - 104, 760, 160, 0.1);
      context.strokeStyle = light(0.16);
      context.lineWidth = 1.4;
      strokeLines(
        context,
        Array.from({ length: 40 }, (_, i): Pair[] => {
          const at = x - 360 + scatter(i) * 700;
          const y = base - 88 + scatter(i + 0.5) * 78;
          return [
            [at, y],
            [at + 18, y],
          ];
        }),
      );
      for (const dx of [-390, -200, 140, 330]) {
        battlement(brush, x + dx, base - 142, 62, 200, 0.18);
        context.fillStyle = shade(0.6);
        context.fillRect(x + dx + 27, base - 108, 8, 20);
      }
      const gate = new Path2D();
      gate.moveTo(x - 34, base + 40);
      gate.lineTo(x - 34, base - 42);
      gate.arc(x, base - 42, 34, Math.PI, 0);
      gate.lineTo(x + 34, base + 40);
      context.fillStyle = DARK;
      context.fill(gate);
      context.strokeStyle = light(0.5);
      context.stroke(gate);
    });
  },

  near(brush: Brush): void {
    brush.ridge(0.7, 30, 6, brush.near, 0.34);
    brush.each(150, 330, (x, i) => {
      const { start, right } = brush.span;
      if (Math.abs(x - mix(start, right, 0.44)) < 190) return;
      tent(brush, x, brush.groundAt(x, 0.7, 30, 6) + 12, 0.85 + scatter(i) * 0.35);
      if (i % 2)
        brush.fire(x + 74, brush.groundAt(x + 74, 0.7, 30, 6) + 8, brush.travelled + x, 0.55);
    });
    brush.once(0.44, (x) => horse(brush, x, brush.height * 0.7));
  },
};

function battlement(
  brush: Brush,
  x: number,
  y: number,
  wide: number,
  tall: number,
  tint: number,
): void {
  const teeth = Math.max(3, Math.round(wide / 20));
  const step = wide / (teeth * 2 - 1);
  const points: Pair[] = [[x, y + tall]];
  for (let i = 0; i < teeth * 2 - 1; i++) {
    const top = i % 2 ? y : y - 11;
    points.push([x + i * step, top], [x + (i + 1) * step, top]);
  }
  points.push([x + wide, y + tall]);
  brush.solid(polygon(points), brush.far, 0.46, tint);
}

function tent(brush: Brush, x: number, base: number, size: number): void {
  const at = (points: readonly Pair[]): Pair[] => moved(points, x, base, size);
  brush.solid(
    polygon(
      at([
        [-46, 0],
        [-8, -46],
        [34, -46],
        [52, 0],
      ]),
    ),
    brush.near,
    0.5,
    0.12,
  );
  brush.solid(
    polygon(
      at([
        [-46, 0],
        [-8, -46],
        [14, 0],
      ]),
    ),
    brush.near,
    0.5,
    0.2,
  );
  brush.context.fillStyle = DARK;
  brush.context.fill(
    polygon(
      at([
        [-24, 0],
        [-9, -30],
        [-3, 0],
      ]),
    ),
  );
}

function horse(brush: Brush, x: number, base: number): void {
  const { context } = brush;
  const at = (points: readonly Pair[]): Pair[] => moved(points, x, base);
  brush.limbs(
    [
      at([
        [-58, -76],
        [-64, -44],
        [-58, -10],
      ]),
      at([
        [-38, -74],
        [-34, -44],
        [-40, -10],
      ]),
      at([
        [40, -74],
        [36, -44],
        [42, -10],
      ]),
      at([
        [58, -78],
        [66, -46],
        [60, -10],
      ]),
    ],
    13,
    brush.near,
    0.2,
  );
  brush.limbs(
    [
      at([
        [-76, -108],
        [-94, -92],
        [-92, -58],
      ]),
    ],
    9,
    brush.near,
    0.26,
  );
  const body = at([
    [-80, -114],
    [-62, -128],
    [30, -126],
    [50, -152],
    [62, -188],
    [74, -206],
    [80, -196],
    [104, -180],
    [122, -160],
    [116, -148],
    [96, -152],
    [86, -140],
    [80, -104],
    [68, -76],
    [40, -66],
    [-50, -66],
    [-76, -80],
  ]);
  brush.solid(polygon(body), brush.near, 0.65, 0.22);
  context.strokeStyle = light(0.34);
  context.lineWidth = 1.5;
  strokeLines(context, [
    at([
      [-78, -100],
      [76, -100],
    ]),
    at([
      [-68, -82],
      [70, -82],
    ]),
    at([
      [-40, -127],
      [-40, -67],
    ]),
    at([
      [2, -126],
      [2, -67],
    ]),
    at([
      [42, -140],
      [42, -67],
    ]),
    at([
      [54, -160],
      [92, -146],
    ]),
    at([
      [64, -188],
      [98, -170],
    ]),
  ]);
  context.strokeStyle = light(0.6);
  context.lineWidth = 4;
  strokeLines(
    context,
    Array.from({ length: 6 }, (_, i) =>
      at([
        [66 - i * 5.5, -196 + i * 12],
        [54 - i * 6.5, -198 + i * 12],
      ]),
    ),
  );
  context.fillStyle = DARK;
  context.fill(circle(x + 88, base - 178, 3.4));
  brush.block(x - 22, base - 96, 20, 24, brush.near, 0.6, 0.06);
  brush.block(x - 84, base - 14, 168, 10, brush.near, 0.6, 0.26);
  for (const dx of [-58, 58]) {
    brush.solid(circle(x + dx, base, 15), brush.near, 0.65, 0.2);
    brush.solid(circle(x + dx, base, 4), brush.near, 0.65, 0.5);
  }
}
