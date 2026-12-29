import { Pair, scatter, moved } from '../../maths';
import { polygon } from '../../sketch';
import { Brush } from '../brush';
import { temple, trireme } from '../details';
import { Place } from '../place';

export const aegean: Place = {
  sea: true,

  far(brush: Brush): void {
    const horizon = brush.height * 0.53;
    brush.each(330, 580, (x, i) => {
      const wide = 150 + scatter(i) * 110;
      const tall = 56 + scatter(i + 0.5) * 66;
      const island: Pair[] = [
        [-1, 0],
        [-0.72, -0.34],
        [-0.5, -0.42],
        [-0.24, -0.92],
        [-0.06, -1],
        [0.08, -0.66],
        [0.5, -0.66],
        [0.66, -0.24],
        [1, 0],
      ];
      brush.solid(polygon(moved(island, x, horizon + 2, wide, tall)), brush.far, 0.4);
      temple(brush, x + wide * 0.29, horizon - tall * 0.62, 52, 27, 4);
    });

    brush.water(0.53, 0.42);
  },

  near(brush: Brush): void {
    brush.water(0.53, 0);
    brush.glints(0.53, 190);
    brush.each(480, 820, (x, i) => {
      const bob = Math.sin(brush.travelled * 0.004 + i * 2) * 2.5;
      trireme(brush, x, brush.height * 0.53 + 48 + bob, i % 2 ? 0.78 : 1);
    });
  },
};
