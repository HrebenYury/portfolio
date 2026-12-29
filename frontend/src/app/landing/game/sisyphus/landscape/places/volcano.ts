import { Pair, scatter, moved } from '../../maths';
import { DARK, circle, polygon, strokeLines, light } from '../../sketch';
import { Brush, FLAME } from '../brush';
import { Place } from '../place';

export const volcano: Place = {
  far(brush: Brush): void {
    const { context } = brush;
    brush.ridge(0.57, 74, 13, brush.far, 0.24);
    brush.once(0.42, (x) => {
      const base = brush.height * 0.66;
      const top = base - 222;
      for (let i = 0; i < 7; i++) {
        const rise = (brush.travelled * 0.00035 + i / 7) % 1;
        context.fillStyle = light(0.17 * Math.sin(rise * Math.PI));
        context.fill(circle(x + rise * 90 + scatter(i) * 24, top - 6 - rise * 130, 15 + rise * 38));
      }
      brush.glow(x, top, 170, 0.5);
      const cone: Pair[] = [
        [-440, 90],
        [-380, 0],
        [-250, -62],
        [-150, -132],
        [-62, -222],
        [-30, -212],
        [6, -218],
        [34, -210],
        [66, -224],
        [140, -140],
        [246, -70],
        [380, 0],
        [440, 90],
      ];
      brush.solid(polygon(moved(cone, x, base)), brush.far, 0.42);
      const streams: Pair[][] = [
        [
          [-26, -212],
          [-34, -172],
          [-18, -140],
          [-46, -92],
          [-38, -40],
          [-70, 20],
        ],
        [
          [12, -216],
          [20, -178],
          [44, -142],
          [38, -104],
          [76, -52],
          [82, 20],
        ],
        [
          [-18, -140],
          [4, -108],
          [-2, -70],
          [16, -30],
        ],
      ];
      const lava = streams.map((line) => moved(line, x, base));
      context.strokeStyle = 'rgb(240 163 94 / 0.25)';
      context.lineWidth = 15;
      strokeLines(context, lava);
      context.strokeStyle = FLAME;
      context.lineWidth = 5;
      strokeLines(context, lava);
    });
  },

  near(brush: Brush): void {
    const { context } = brush;
    brush.spikes(0.68, 54, 14, brush.near, 0.32);
    brush.each(180, 460, (x, i) => {
      const y = brush.height * 0.7 + scatter(i) * 14;
      brush.glow(x, y, 80, 0.3);
      context.fillStyle = FLAME;
      context.beginPath();
      context.ellipse(x, y, 40 + scatter(i + 0.4) * 24, 5, 0, 0, Math.PI * 2);
      context.fill();
    });
    brush.once(0.45, (x) => forge(brush, x, brush.height * 0.7));
  },
};

function forge(brush: Brush, x: number, base: number): void {
  const { context } = brush;
  brush.solid(
    polygon([
      [x - 150, base + 30],
      [x - 136, base - 92],
      [x - 84, base - 124],
      [x + 10, base - 116],
      [x + 44, base - 78],
      [x + 56, base + 30],
    ]),
    brush.near,
    0.55,
    0.1,
  );
  const mouth = new Path2D();
  mouth.moveTo(x - 104, base + 30);
  mouth.lineTo(x - 104, base - 32);
  mouth.arc(x - 54, base - 32, 50, Math.PI, 0);
  mouth.lineTo(x - 4, base + 30);
  context.fillStyle = DARK;
  context.fill(mouth);
  context.strokeStyle = light(0.5);
  context.stroke(mouth);
  brush.fire(x - 54, base + 4, brush.travelled, 1.7);
  brush.block(x + 96, base - 16, 28, 40, brush.near, 0.55, 0.1);
  brush.solid(
    polygon([
      [x + 66, base - 38],
      [x + 142, base - 38],
      [x + 142, base - 28],
      [x + 124, base - 16],
      [x + 96, base - 16],
      [x + 90, base - 26],
    ]),
    brush.near,
    0.65,
    0.34,
  );
  const lift = Math.abs(Math.sin(brush.travelled * 0.006)) * 0.9;
  context.save();
  context.translate(x + 168, base - 46);
  context.rotate(lift);
  brush.block(-52, -3, 54, 5, brush.near, 0.6, 0.2);
  brush.block(-64, -13, 18, 25, brush.near, 0.65, 0.4);
  context.restore();
  brush.limbs(
    [
      [
        [x + 176, base - 56],
        [x + 168, base - 30],
        [x + 184, base + 22],
      ],
      [
        [x + 184, base - 22],
        [x + 200, base + 22],
      ],
      [
        [x + 178, base - 66],
        [x + 168, base - 46],
      ],
    ],
    10,
    brush.near,
    0.16,
  );
  brush.solid(circle(x + 178, base - 78, 11), brush.near, 0.6, 0.2);
}
