import { Pair } from '../../maths';
import { polygon, strokeLines, light } from '../../sketch';
import { Brush } from '../brush';
import { temple, grove } from '../details';
import { Place } from '../place';

export const olympus: Place = {
  far(brush: Brush): void {
    const { context } = brush;
    const base = brush.height * 0.66;
    brush.ridge(0.57, 60, 5, brush.far, 0.2);
    brush.once(0.36, (x) => {
      const peaks: Pair[] = [
        [-430, 0],
        [-330, -58],
        [-268, -84],
        [-256, -134],
        [-172, -134],
        [-160, -146],
        [-122, -206],
        [-92, -192],
        [-34, -268],
        [-8, -254],
        [26, -262],
        [78, -186],
        [98, -168],
        [106, -116],
        [228, -116],
        [246, -84],
        [318, -52],
        [430, 0],
      ];
      const at = ([px, py]: Pair): Pair => [x + px, base + py];
      brush.solid(
        polygon([...peaks, [430, 90], [-430, 90]].map((p) => at(p as Pair))),
        brush.far,
        0.42,
      );
      const snow: Pair[] = [
        [-122, -206],
        [-92, -192],
        [-34, -268],
        [-8, -254],
        [26, -262],
        [78, -186],
        [58, -190],
        [44, -206],
        [24, -178],
        [2, -204],
        [-22, -170],
        [-48, -198],
        [-70, -168],
        [-94, -178],
      ];
      context.fillStyle = light(0.34);
      context.fill(polygon(snow.map(at)));
      context.strokeStyle = light(0.2);
      context.lineWidth = 1.5;
      strokeLines(context, [
        (
          [
            [-34, -168],
            [-58, -120],
            [-40, -84],
            [-72, -30],
          ] as Pair[]
        ).map(at),
        (
          [
            [60, -160],
            [84, -118],
            [70, -74],
            [98, -34],
          ] as Pair[]
        ).map(at),
        (
          [
            [-176, -128],
            [-190, -88],
            [-168, -52],
          ] as Pair[]
        ).map(at),
      ]);
      temple(brush, x + 166, base - 116, 104, 50, 6);
      temple(brush, x - 214, base - 134, 66, 34, 4);
      mist(brush, x - 40, base - 74, 330);
      mist(brush, x + 150, base - 34, 260);
      mist(brush, x - 250, base - 28, 230);
    });
  },

  near(brush: Brush): void {
    brush.ridge(0.69, 52, 8, brush.near, 0.34);
    grove(brush, 0.69, 52, 8, 5);
  },
};

function mist(brush: Brush, x: number, y: number, wide: number): void {
  const { context } = brush;
  for (const [dx, dy, rx, ry] of [
    [0, 0, 0.5, 0.05],
    [-0.2, -0.035, 0.18, 0.06],
    [0.08, -0.055, 0.2, 0.075],
    [0.27, -0.02, 0.15, 0.05],
  ]) {
    context.fillStyle = light(0.11);
    context.beginPath();
    context.ellipse(x + dx * wide, y + dy * wide, rx * wide, ry * wide, 0, 0, Math.PI * 2);
    context.fill();
  }
}
