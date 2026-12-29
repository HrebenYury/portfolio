import { Pair, moved } from '../../maths';
import { DARK, circle, polygon, strokeLines, light, shade } from '../../sketch';
import { Brush, FLAME } from '../brush';
import { grove } from '../details';
import { Place } from '../place';

export const crete: Place = {
  far(brush: Brush): void {
    const { context } = brush;
    brush.ridge(0.56, 104, 9, brush.far, 0.28);
    brush.once(0.4, (x) => {
      const base = brush.height * 0.66;
      brush.block(x - 270, base - 62, 540, 120, brush.far, 0.42, 0.06);
      brush.block(x - 196, base - 124, 350, 62, brush.far, 0.42, 0.1);
      brush.block(x - 96, base - 178, 190, 54, brush.far, 0.42, 0.14);
      for (const [left, top, count, tall] of [
        [-250, -54, 11, 46],
        [-178, -116, 7, 46],
        [-80, -170, 4, 40],
      ]) {
        brush.block(x + left - 6, base + top, count * 47 - 12, tall, brush.far, 0.2);
        context.fillStyle = shade(0.5);
        context.fillRect(x + left - 6, base + top, count * 47 - 12, tall);
        for (let i = 0; i < count; i++) {
          const at = x + left + 6 + i * 45;
          brush.solid(
            polygon([
              [at - 6.5, base + top],
              [at + 6.5, base + top],
              [at + 4, base + top + tall],
              [at - 4, base + top + tall],
            ]),
            brush.far,
            0.5,
            0.34,
          );
        }
      }
      for (const [dx, y] of [
        [0, -178],
        [-160, -124],
        [128, -124],
        [220, -62],
      ]) {
        horns(brush, x + dx, base + y, 1);
      }
    });
  },

  near(brush: Brush): void {
    const { context } = brush;
    brush.ridge(0.69, 34, 5, brush.near, 0.34);
    grove(brush, 0.69, 34, 5, 11);
    brush.once(0.42, (x) => {
      const base = brush.height * 0.7;
      for (const [level, wide] of [600, 720, 840].entries()) {
        const top = base - 62 + level * 24;
        brush.block(x - wide / 2, top, wide, 240, brush.near, 0.45, 0.1);
        const key: Pair[] = [];
        for (let at = x - wide / 2 + 10; at < x + wide / 2 - 24; at += 24) {
          key.push([at, top + 17], [at, top + 5], [at + 17, top + 5], [at + 17, top + 13]);
          key.push([at + 8, top + 13], [at + 8, top + 17], [at + 24, top + 17]);
        }
        context.strokeStyle = light(0.42);
        context.lineWidth = 1.6;
        strokeLines(context, [key]);
      }
      brush.block(x - 40, base - 86, 80, 130, brush.near, 0.55, 0.2);
      context.fillStyle = DARK;
      context.fillRect(x - 25, base - 66, 50, 110);
      horns(brush, x, base - 86, 1.5);
      minotaur(brush, x + 128, base - 62);
    });
  },
};

function horns(brush: Brush, x: number, base: number, size: number): void {
  const at = ([px, py]: Pair): Pair => [x + px * size, base + py * size];
  const shape: Pair[] = [
    [-17, 0],
    [-20, -24],
    [-11, -9],
    [0, -6],
    [11, -9],
    [20, -24],
    [17, 0],
  ];
  brush.solid(polygon(shape.map(at)), brush.far, 0.55, 0.36);
}

function minotaur(brush: Brush, x: number, base: number): void {
  const at = (points: readonly Pair[]): Pair[] => moved(points, x, base);
  brush.limbs(
    [
      at([
        [-5, -36],
        [-12, -18],
        [-9, 0],
      ]),
      at([
        [6, -36],
        [12, -18],
        [10, 0],
      ]),
      at([
        [-12, -62],
        [-24, -46],
        [-18, -32],
      ]),
      at([
        [13, -62],
        [25, -50],
        [28, -66],
      ]),
    ],
    8,
    brush.near,
    0.14,
  );
  brush.limbs(
    [
      at([
        [28, -28],
        [28, -88],
      ]),
    ],
    2,
    brush.near,
    0.4,
  );
  const blade = at([
    [28, -90],
    [42, -98],
    [44, -78],
    [28, -80],
    [14, -78],
    [16, -98],
  ]);
  brush.solid(polygon(blade), brush.near, 0.6, 0.4);
  const chest = at([
    [-16, -66],
    [16, -66],
    [9, -34],
    [-9, -34],
  ]);
  brush.solid(polygon(chest), brush.near, 0.55, 0.14);
  const head = at([
    [-9, -80],
    [-22, -84],
    [-24, -96],
    [-15, -87],
    [0, -86],
    [15, -87],
    [24, -96],
    [22, -84],
    [9, -80],
    [6, -64],
    [-6, -64],
  ]);
  brush.solid(polygon(head), brush.near, 0.6, 0.18);
  brush.context.fillStyle = FLAME;
  brush.context.fill(circle(x - 4, base - 77, 1.8));
  brush.context.fill(circle(x + 4, base - 77, 1.8));
}
