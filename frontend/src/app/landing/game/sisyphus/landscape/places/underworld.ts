import { DARK, circle, polygon, strokeLines, light } from '../../sketch';
import { Brush, FLAME } from '../brush';
import { column } from '../details';
import { Place } from '../place';

export const underworld: Place = {
  sea: true,

  far(brush: Brush): void {
    const { context } = brush;
    brush.spikes(0.57, 190, 5, brush.far, 0.3);
    brush.once(0.39, (x) => {
      const base = brush.height * 0.66;
      const gate = new Path2D();
      gate.rect(x - 112, base - 176, 224, 230);
      brush.solid(gate, brush.far, 0.44, 0.08);
      brush.solid(
        polygon([
          [x - 130, base - 176],
          [x, base - 226],
          [x + 130, base - 176],
        ]),
        brush.far,
        0.44,
        0.14,
      );
      const opening = new Path2D();
      opening.rect(x - 52, base - 140, 104, 200);
      context.fillStyle = DARK;
      context.fill(opening);
      context.strokeStyle = light(0.4);
      context.stroke(opening);
      for (const side of [-1, 1]) {
        column(brush, x + side * 82, base + 30, 200, 26, true);
        column(brush, x + side * 146, base + 30, 84, 9, true);
        brush.fire(x + side * 146, base - 62, brush.travelled + side * 90, 1);
      }
      skull(brush, x, base - 194);
    });
  },

  near(brush: Brush): void {
    brush.spikes(0.62, 78, 9, brush.near, 0.3);
    brush.water(0.635, 0.42);
    brush.glints(0.635, 90);
    brush.once(0.42, (x) => {
      ferryman(brush, x, brush.height * 0.66 + Math.sin(brush.travelled * 0.004) * 2);
    });
  },
};

function skull(brush: Brush, x: number, y: number): void {
  const { context } = brush;
  context.fillStyle = light(0.6);
  context.fill(circle(x, y - 3, 11));
  context.fillRect(x - 6, y + 4, 12, 8);
  context.fillStyle = DARK;
  context.fill(circle(x - 4.2, y - 2, 2.9));
  context.fill(circle(x + 4.2, y - 2, 2.9));
}

function ferryman(brush: Brush, x: number, y: number): void {
  const { context } = brush;
  context.strokeStyle = light(0.6);
  context.lineWidth = 2.2;
  strokeLines(context, [
    [
      [x + 44, y - 92],
      [x + 62, y + 22],
    ],
  ]);
  const cloak = new Path2D();
  cloak.moveTo(x + 30, y - 78);
  cloak.quadraticCurveTo(x + 14, y - 76, x + 14, y - 58);
  cloak.quadraticCurveTo(x + 8, y - 26, x + 6, y);
  cloak.lineTo(x + 46, y);
  cloak.quadraticCurveTo(x + 46, y - 40, x + 40, y - 62);
  cloak.quadraticCurveTo(x + 40, y - 76, x + 30, y - 78);
  brush.solid(cloak, brush.near, 0.6, 0.1);
  context.fillStyle = DARK;
  context.beginPath();
  context.ellipse(x + 21, y - 62, 5, 8, 0.2, 0, Math.PI * 2);
  context.fill();
  const boat = new Path2D();
  boat.moveTo(x - 86, y - 30);
  boat.quadraticCurveTo(x - 66, y - 2, x - 20, y - 2);
  boat.lineTo(x + 48, y - 2);
  boat.quadraticCurveTo(x + 76, y - 6, x + 88, y - 26);
  boat.quadraticCurveTo(x + 84, y + 18, x + 46, y + 19);
  boat.lineTo(x - 40, y + 19);
  boat.quadraticCurveTo(x - 82, y + 16, x - 86, y - 30);
  brush.solid(boat, brush.near, 0.6, 0.12);
  context.fillStyle = FLAME;
  context.fill(circle(x - 85, y - 38, 4));
  context.fillStyle = 'rgb(240 163 94 / 0.2)';
  context.fill(circle(x - 85, y - 38, 15));
}
