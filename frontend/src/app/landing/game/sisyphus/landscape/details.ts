import { scatter } from '../maths';
import { circle, polygon, strokeLines, light, shade } from '../sketch';
import { Brush } from './brush';

export function temple(
  brush: Brush,
  x: number,
  base: number,
  wide: number,
  tall: number,
  columns: number,
): void {
  const { context } = brush;
  const left = x - wide / 2;
  const step = tall * 0.055;
  const roof = tall * 0.3;
  const beam = tall * 0.13;
  const top = base - tall + roof + beam;
  const floor = base - step * 3;
  const hall = new Path2D();
  hall.rect(left + wide * 0.05, top, wide * 0.9, floor - top);
  brush.solid(hall, brush.far, 0.2);
  context.fillStyle = shade(0.45);
  context.fill(hall);

  const thick = Math.min((wide / columns) * 0.46, tall * 0.13);
  for (let i = 0; i < columns; i++) {
    const at = left + wide * 0.09 + ((wide * 0.82) / (columns - 1)) * i;
    const shaft = polygon([
      [at - thick * 0.42, top],
      [at + thick * 0.42, top],
      [at + thick * 0.54, floor],
      [at - thick * 0.54, floor],
    ]);
    brush.solid(shaft, brush.far, 0.5, 0.36);
  }
  for (let i = 0; i < 3; i++) {
    const slab = new Path2D();
    slab.rect(left - i * step, floor + i * step, wide + i * step * 2, step);
    brush.solid(slab, brush.far, 0.36, 0.24);
  }
  const lintel = new Path2D();
  lintel.rect(left, top - beam, wide, beam);
  brush.solid(lintel, brush.far, 0.5, 0.3);
  brush.solid(
    polygon([
      [left - wide * 0.03, top - beam],
      [x, base - tall],
      [left + wide * 1.03, top - beam],
    ]),
    brush.far,
    0.55,
    0.22,
  );
}

export function column(
  brush: Brush,
  x: number,
  base: number,
  tall: number,
  wide: number,
  crowned: boolean,
  fill = brush.near,
): void {
  const { context } = brush;
  const top = base - tall;
  brush.solid(
    polygon([
      [x - wide * 0.42, top + (crowned ? 0 : wide * 0.5)],
      [x - wide * 0.1, top + (crowned ? 0 : wide * 0.1)],
      [x + wide * 0.16, top + (crowned ? 0 : wide * 0.4)],
      [x + wide * 0.42, top],
      [x + wide * 0.5, base],
      [x - wide * 0.5, base],
    ]),
    fill,
    0.55,
    0.24,
  );
  context.strokeStyle = light(0.26);
  context.lineWidth = 1.2;
  strokeLines(
    context,
    [-0.17, 0.17].map((side) => [
      [x + wide * side, top + wide * 0.7],
      [x + wide * side * 1.15, base - 3],
    ]),
  );
  const slabs = [[base - wide * 0.24, 1.36]];
  if (crowned) slabs.push([top - wide * 0.24, 1.44]);
  for (const [y, size] of slabs) {
    const slab = new Path2D();
    slab.rect(x - (wide * size) / 2, y, wide * size, wide * 0.3);
    brush.solid(slab, fill, 0.55, 0.3);
  }
}

export function house(brush: Brush, x: number, base: number, wide: number, tall: number): void {
  const { context } = brush;
  const walls = new Path2D();
  walls.rect(x - wide / 2, base - tall, wide, tall + 8);
  brush.solid(walls, brush.near, 0.4, 0.14);
  brush.solid(
    polygon([
      [x - wide * 0.56, base - tall],
      [x, base - tall - 11],
      [x + wide * 0.56, base - tall],
    ]),
    brush.near,
    0.45,
    0.06,
  );
  context.fillStyle = shade(0.55);
  context.fillRect(x - wide * 0.3, base - tall * 0.66, 5, 7);
  context.fillRect(x + wide * 0.12, base - tall * 0.62, 7, tall * 0.62);
}

export function grove(brush: Brush, level: number, size: number, seed: number, salt: number): void {
  brush.each(40, 128, (x, i) => {
    if (scatter(i + salt) < 0.35) return;
    const at = x + scatter(i + salt * 2) * 60;
    const ground = brush.groundAt(at, level, size, seed) + 6;
    cypress(brush, at, ground, 44 + scatter(i + 0.3) * 34);
    if (scatter(i + salt * 3) > 0.45) cypress(brush, at + 17, ground + 3, 32 + scatter(i) * 20);
  });
}

function cypress(brush: Brush, x: number, base: number, tall: number): void {
  const wide = tall * 0.13;
  const crown = new Path2D();
  crown.moveTo(x, base - tall);
  crown.bezierCurveTo(x + wide, base - tall * 0.7, x + wide * 1.5, base - tall * 0.2, x, base);
  crown.bezierCurveTo(
    x - wide * 1.5,
    base - tall * 0.2,
    x - wide,
    base - tall * 0.7,
    x,
    base - tall,
  );
  brush.solid(crown, brush.near, 0.42);
  brush.context.fillStyle = shade(0.35);
  brush.context.fill(crown);
}

export function trireme(brush: Brush, x: number, y: number, size: number): void {
  const { context } = brush;
  context.save();
  context.translate(x, y);
  context.scale(size, size);
  const hull = new Path2D();
  hull.moveTo(-96, -12);
  hull.quadraticCurveTo(-60, 0, 0, -2);
  hull.quadraticCurveTo(66, -2, 88, -30);
  hull.quadraticCurveTo(94, -46, 80, -50);
  hull.quadraticCurveTo(104, -50, 101, -26);
  hull.quadraticCurveTo(92, 16, 56, 19);
  hull.lineTo(-74, 19);
  hull.lineTo(-114, 10);
  hull.closePath();
  const sail = new Path2D();
  sail.moveTo(-46, -112);
  sail.lineTo(44, -112);
  sail.quadraticCurveTo(30, -70, 42, -30);
  sail.quadraticCurveTo(-4, -20, -50, -30);
  sail.quadraticCurveTo(-64, -72, -46, -112);
  sail.closePath();
  context.strokeStyle = light(0.6);
  context.lineWidth = 2.4;
  strokeLines(context, [
    [
      [-2, -126],
      [-2, 0],
    ],
  ]);
  brush.solid(sail, brush.far, 0.55, 0.3);
  context.strokeStyle = light(0.4);
  context.lineWidth = 1.5;
  for (const turn of [0, 1, 2]) {
    context.beginPath();
    context.arc(-5, -70, 15 - turn * 4.5, 0, Math.PI * 2);
    context.stroke();
  }
  context.lineWidth = 1.8;
  strokeLines(
    context,
    Array.from({ length: 11 }, (_, i) => [
      [-62 + i * 12, 6],
      [-76 + i * 12, 31],
    ]),
  );
  brush.solid(hull, brush.near, 0.6, 0.12);
  context.fillStyle = light(0.8);
  context.fill(circle(-88, 0, 2.6));
  context.restore();
}
