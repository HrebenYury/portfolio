import { Pair, scatter } from '../../maths';
import { polygon, strokeLines, light } from '../../sketch';
import { Brush } from '../brush';
import { column, grove } from '../details';
import { Place } from '../place';

export const delphi: Place = {
  far(brush: Brush): void {
    const { context } = brush;
    const step = 74;
    const points = brush.terrain(
      step,
      (i) => {
        const tall = 60 + Math.abs(Math.sin(i * 0.42 + 1)) * 130 + scatter(i) * 26;
        const top = brush.height * 0.56 - tall;
        return [
          [0, top + 12],
          [step * 0.3, top],
          [step * 0.86, top + 5],
        ];
      },
      brush.far,
      0.36,
    );
    const seams = points
      .filter(([x], i) => i % 3 && x > brush.span.left && x < brush.span.right)
      .map(([x, y], i): Pair[] => [
        [x, y + 10],
        [x - 5, y + 46],
        [x + 5, y + (i % 2 ? 66 : 92)],
      ]);
    context.strokeStyle = light(0.16);
    strokeLines(context, seams);
  },

  near(brush: Brush): void {
    const { context } = brush;
    brush.ridge(0.61, 56, 7, brush.near, 0.3);
    brush.each(620, 1180, (x) => {
      const top = brush.height * 0.61 - 6;
      const bowl = new Path2D();
      bowl.ellipse(x - 250, top + 6, 138, 74, 0, Math.PI, Math.PI * 2);
      brush.solid(bowl, brush.near, 0.4, 0.08);
      context.strokeStyle = light(0.32);
      context.lineWidth = 1.5;
      for (const size of [0.84, 0.68, 0.52, 0.36]) {
        context.beginPath();
        context.ellipse(x - 250, top + 6, 138 * size, 74 * size, 0, Math.PI, Math.PI * 2);
        context.stroke();
      }
      strokeLines(
        context,
        [-0.7, -0.36, 0, 0.36, 0.7].map((turn) => [
          [x - 250 + Math.sin(turn * 1.5) * 50, top + 6 - Math.cos(turn * 1.5) * 27],
          [x - 250 + Math.sin(turn * 1.5) * 138, top + 6 - Math.cos(turn * 1.5) * 74],
        ]),
      );
      tholos(brush, x + 90, top + 4);
    });
    brush.ridge(0.71, 36, 8, brush.near, 0.36);
    brush.each(140, 330, (x, i) => {
      const ground = brush.groundAt(x, 0.71, 36, 8) + 8;
      column(brush, x, ground, 58 + scatter(i) * 34, 13, scatter(i + 0.5) > 0.5);
      column(brush, x + 34, ground + 3, 22 + scatter(i + 0.2) * 34, 13, false);
      const drum = new Path2D();
      drum.ellipse(x + 74, ground - 2, 13, 8, -0.2, 0, Math.PI * 2);
      brush.solid(drum, brush.near, 0.5, 0.2);
    });
    grove(brush, 0.71, 36, 8, 7);
  },
};

function tholos(brush: Brush, x: number, base: number): void {
  for (const [dx, tall, crowned] of [
    [-74, 40, false],
    [-46, 62, false],
    [46, 28, false],
    [74, 52, false],
    [-22, 104, true],
    [4, 104, true],
    [30, 104, true],
  ] as const) {
    column(brush, x + dx, base, tall, 13, crowned);
  }
  const beam = polygon([
    [x - 36, base - 107],
    [x - 34, base - 126],
    [x + 40, base - 126],
    [x + 46, base - 116],
    [x + 42, base - 107],
  ]);
  brush.solid(beam, brush.near, 0.55, 0.28);
  for (const [i, wide] of [196, 216].entries()) {
    const slab = new Path2D();
    slab.rect(x - wide / 2, base + i * 6, wide, 6);
    brush.solid(slab, brush.near, 0.45, 0.2);
  }
}
