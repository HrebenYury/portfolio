import { Pair, mix, scatter, moved } from '../../maths';
import { circle, polygon, strokeLines, light, shade } from '../../sketch';
import { Brush, FLAME } from '../brush';
import { column } from '../details';
import { Place } from '../place';

export const garden: Place = {
  far(brush: Brush): void {
    brush.ridge(0.55, 118, 11, brush.far, 0.28);
    brush.each(300, 520, (x, i) => {
      const base = brush.height * 0.58;
      column(brush, x, base + 20, 120 + scatter(i) * 50, 20, i % 2 === 0, brush.far);
      column(brush, x + 58, base + 24, 70 + scatter(i + 0.4) * 70, 20, false, brush.far);
    });
  },

  near(brush: Brush): void {
    brush.ridge(0.69, 40, 10, brush.near, 0.34);
    brush.each(130, 215, (x, i) => {
      const { start, right } = brush.span;
      if (Math.abs(x - mix(start, right, 0.46)) < 110) return;
      petrified(brush, x, brush.groundAt(x, 0.69, 40, 10) + 8, i);
    });
    brush.once(0.46, (x) => medusa(brush, x, brush.groundAt(x, 0.69, 40, 10) + 10));
  },
};

function petrified(brush: Brush, x: number, base: number, index: number): void {
  const { context } = brush;
  const side = scatter(index + 0.7) > 0.5 ? 1 : -1;
  const at = (points: readonly Pair[]): Pair[] => moved(points, x, base, side, 1);
  const stance = index % 3;
  const arms: Pair[][][] = [
    [
      [
        [8, -58],
        [20, -70],
        [12, -84],
      ],
      [
        [-8, -58],
        [-20, -48],
        [-14, -36],
      ],
    ],
    [
      [
        [8, -58],
        [22, -54],
        [32, -62],
      ],
      [
        [-8, -58],
        [-16, -44],
        [-22, -34],
      ],
    ],
    [
      [
        [8, -58],
        [18, -70],
        [6, -78],
      ],
      [
        [-8, -58],
        [6, -66],
        [12, -76],
      ],
    ],
  ];
  const legs: Pair[][] =
    stance === 1
      ? [
          [
            [4, -32],
            [20, -20],
            [18, 0],
          ],
          [
            [-4, -32],
            [-14, -16],
            [-28, -2],
          ],
        ]
      : [
          [
            [4, -32],
            [10, -16],
            [9, 0],
          ],
          [
            [-4, -32],
            [-10, -16],
            [-12, 0],
          ],
        ];
  brush.limbs([...legs, ...arms[stance]].map(at), 7, brush.near, 0.34);
  brush.solid(
    polygon(
      at([
        [-10, -62],
        [10, -62],
        [8, -40],
        [13, -24],
        [-13, -24],
        [-8, -40],
      ]),
    ),
    brush.near,
    0.55,
    0.34,
  );
  brush.solid(circle(x, base - 72, 7.5), brush.near, 0.55, 0.36);
  context.strokeStyle = light(0.6);
  context.lineWidth = 3;
  context.beginPath();
  context.arc(x - side * 2, base - 73, 11, Math.PI * 1.1, Math.PI * 1.75);
  context.stroke();
  if (stance === 0)
    brush.limbs(
      [
        at([
          [-16, -98],
          [44, -70],
        ]),
      ],
      2,
      brush.near,
      0.5,
    );
  if (stance === 1) {
    brush.solid(circle(x + side * 32, base - 54, 16), brush.near, 0.6, 0.3);
    brush.solid(circle(x + side * 32, base - 54, 5), brush.near, 0.5, 0.4);
  }
  context.strokeStyle = shade(0.5);
  context.lineWidth = 1.3;
  strokeLines(context, [
    at([
      [-6, -60],
      [0, -50],
      [-4, -42],
      [3, -32],
    ]),
  ]);
}

function medusa(brush: Brush, x: number, base: number): void {
  const { context } = brush;
  const wave = brush.travelled * 0.012;
  const tail = new Path2D();
  tail.moveTo(x - 12, base - 62);
  tail.bezierCurveTo(x - 26, base - 30, x - 40, base - 4, x + 8, base - 4);
  tail.bezierCurveTo(x + 60, base - 2, x + 84, base - 4, x + 92, base - 22);
  tail.bezierCurveTo(x + 82, base + 10, x + 40, base + 12, x, base + 12);
  tail.bezierCurveTo(x - 62, base + 12, x + 12, base - 26, x + 12, base - 62);
  tail.closePath();
  brush.solid(tail, brush.near, 0.6, 0.12);
  const hair = Array.from({ length: 11 }, (_, i): Pair[] => {
    const angle = Math.PI * mix(0.9, 2.1, i / 10);
    return Array.from({ length: 6 }, (_, k): Pair => {
      const reach = 9 + k * 5.4;
      const bend = angle + Math.sin(wave + i * 1.7 + k * 0.95) * 0.06 * k;
      return [x + Math.cos(bend) * reach, base - 106 + Math.sin(bend) * reach];
    });
  });
  brush.limbs(hair, 3.4, brush.near, 0.16);
  context.fillStyle = light(0.7);
  for (const strand of hair) context.fill(circle(...strand[5], 3));
  brush.limbs(
    [
      [
        [x - 12, base - 84],
        [x - 32, base - 74],
        [x - 44, base - 92],
      ],
      [
        [x + 12, base - 84],
        [x + 32, base - 72],
        [x + 42, base - 90],
      ],
    ],
    7,
    brush.near,
    0.12,
  );
  brush.solid(
    polygon([
      [x - 15, base - 90],
      [x + 15, base - 90],
      [x + 10, base - 68],
      [x + 13, base - 56],
      [x - 13, base - 56],
      [x - 10, base - 68],
    ]),
    brush.near,
    0.55,
    0.14,
  );
  brush.solid(circle(x, base - 105, 13), brush.near, 0.6, 0.2);
  brush.glow(x, base - 106, 36, 0.4);
  context.fillStyle = FLAME;
  context.fill(circle(x - 5, base - 106, 2.6));
  context.fill(circle(x + 5, base - 106, 2.6));
}
