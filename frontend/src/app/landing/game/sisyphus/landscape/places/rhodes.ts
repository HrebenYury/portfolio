import { Pair, moved } from '../../maths';
import { circle, polygon, strokeLines, light } from '../../sketch';
import { Brush } from '../brush';
import { temple, house, trireme } from '../details';
import { Place } from '../place';

export const rhodes: Place = {
  sea: true,

  far(brush: Brush): void {
    const horizon = brush.height * 0.53;
    brush.each(120, 1240, (x, i) => {
      const hill: Pair[] = [
        [-210, 0],
        [-120, -44],
        [-40, -78],
        [40, -58],
        [120, -66],
        [220, 0],
      ];
      brush.solid(polygon(moved(hill, x, horizon + 2)), brush.far, 0.4);
      temple(brush, x + (i % 2 ? 90 : -30), horizon - 60, 60, 32, 5);
    });
    brush.water(0.53, 0.42);
  },

  near(brush: Brush): void {
    brush.water(0.53, 0);
    brush.glints(0.53, 190);
    brush.once(0.42, (x) => {
      const base = brush.height * 0.66;
      for (const side of [-1, 1]) {
        brush.block(x + side * 158 - 128, base, 256, 260, brush.near, 0.5, 0.12);
        brush.block(x + side * 134 - 16, base - 44, 32, 60, brush.near, 0.5, 0.18);
        brush.fire(x + side * 134, base - 46, brush.travelled + side * 70, 0.7);
      }
      brush.context.save();
      brush.context.translate(x, base);
      brush.context.scale(0.8, 0.8);
      colossus(brush, 0, 0);
      brush.context.restore();
      house(brush, x - 250, base, 54, 28);
      house(brush, x + 188, base, 48, 24);
      house(brush, x + 248, base, 58, 32);
    });
    brush.once(0.74, (x) => {
      const bob = Math.sin(brush.travelled * 0.004) * 2.5;
      trireme(brush, x, brush.height * 0.53 + 52 + bob, 0.9);
    });
  },
};

function colossus(brush: Brush, x: number, base: number): void {
  const { context } = brush;
  const at = (points: readonly Pair[]): Pair[] => moved(points, x, base);
  for (const side of [-1, 1])
    brush.block(x + side * 62 - 34, base - 18, 68, 50, brush.near, 0.5, 0.2);
  brush.limbs(
    [
      at([
        [-12, -132],
        [-40, -84],
        [-60, -32],
      ]),
      at([
        [12, -132],
        [40, -84],
        [60, -32],
      ]),
    ],
    22,
    brush.near,
    0.22,
  );
  brush.limbs(
    [
      at([
        [28, -206],
        [52, -236],
        [46, -276],
      ]),
      at([
        [-28, -206],
        [-52, -178],
        [-36, -148],
      ]),
    ],
    14,
    brush.near,
    0.22,
  );
  const body = at([
    [-34, -214],
    [34, -214],
    [22, -160],
    [30, -118],
    [-30, -118],
    [-22, -160],
  ]);
  brush.solid(polygon(body), brush.near, 0.55, 0.22);
  context.strokeStyle = light(0.3);
  context.lineWidth = 1.6;
  strokeLines(context, [
    at([
      [0, -206],
      [0, -150],
    ]),
    at([
      [-22, -188],
      [0, -182],
      [22, -188],
    ]),
    at([
      [-26, -142],
      [0, -136],
      [26, -142],
    ]),
    at([
      [-14, -136],
      [-10, -118],
    ]),
    at([
      [12, -136],
      [10, -118],
    ]),
  ]);
  const rays = Array.from({ length: 7 }, (_, i): Pair[] => {
    const angle = Math.PI * (1.08 + i * 0.14);
    return [
      [x + Math.cos(angle) * 14, base - 236 + Math.sin(angle) * 14],
      [x + Math.cos(angle) * 31, base - 236 + Math.sin(angle) * 31],
    ];
  });
  context.strokeStyle = light(0.6);
  context.lineWidth = 2.6;
  strokeLines(context, rays);
  brush.solid(circle(x, base - 234, 16), brush.near, 0.6, 0.26);
  brush.block(x + 36, base - 290, 20, 12, brush.near, 0.6, 0.4);
  brush.fire(x + 46, base - 290, brush.travelled, 1);
}
