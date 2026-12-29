import { Pair, scatter, moved } from '../../maths';
import { circle, polygon, strokeLines, light } from '../../sketch';
import { Brush } from '../brush';
import { temple, house, grove } from '../details';
import { Place } from '../place';

export const athens: Place = {
  far(brush: Brush): void {
    const { context } = brush;
    const base = brush.height * 0.64;
    brush.ridge(0.56, 74, 6, brush.far, 0.24);
    brush.once(0.4, (x) => {
      const top = base - 92;
      const rock: Pair[] = [
        [-300, 40],
        [-262, -20],
        [-236, -34],
        [-222, -78],
        [-196, -92],
        [204, -92],
        [222, -66],
        [250, -52],
        [268, -8],
        [320, 40],
        [320, 120],
        [-300, 120],
      ];
      brush.solid(polygon(moved(rock, x, base)), brush.far, 0.42);
      context.strokeStyle = light(0.2);
      context.lineWidth = 1.5;
      strokeLines(
        context,
        [-190, -128, -64, 10, 84, 150, 206].map((px, n) => [
          [x + px, top + 16],
          [x + px + 9 - scatter(n) * 20, top + 44],
          [x + px - 5 + scatter(n + 4) * 12, top + 66 + scatter(n + 2) * 26],
        ]),
      );
      const wall = new Path2D();
      wall.rect(x - 200, top - 9, 408, 13);
      brush.solid(wall, brush.far, 0.36, 0.1);
      temple(brush, x + 24, top - 8, 212, 92, 8);
      temple(brush, x - 146, top - 8, 74, 44, 4);
      statue(brush, x + 172, top - 8);
    });
  },

  near(brush: Brush): void {
    brush.ridge(0.69, 38, 4, brush.near, 0.34);
    brush.each(90, 210, (x, i) => {
      const ground = brush.groundAt(x, 0.69, 38, 4) + 8;
      house(brush, x, ground, 44 + scatter(i) * 22, 20 + scatter(i + 0.4) * 12);
      if (scatter(i + 0.7) > 0.35) house(brush, x + 52, ground + 7, 38, 18);
    });
    grove(brush, 0.69, 38, 4, 3);
  },
};

function statue(brush: Brush, x: number, base: number): void {
  const { context } = brush;
  const body = polygon([
    [x - 9, base],
    [x - 6, base - 34],
    [x - 8, base - 48],
    [x - 3, base - 54],
    [x + 4, base - 54],
    [x + 8, base - 47],
    [x + 6, base - 32],
    [x + 9, base],
  ]);
  brush.solid(body, brush.far, 0.5, 0.3);
  brush.solid(circle(x, base - 60, 5.5), brush.far, 0.5, 0.3);
  context.strokeStyle = light(0.55);
  context.lineWidth = 1.7;
  strokeLines(context, [
    [
      [x + 6, base - 46],
      [x + 17, base - 44],
    ],
    [
      [x + 17, base],
      [x + 17, base - 78],
    ],
  ]);
}
