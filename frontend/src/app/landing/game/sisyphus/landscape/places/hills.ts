import { Brush } from '../brush';
import { Place } from '../place';

export const hills: Place = {
  far(brush: Brush): void {
    brush.ridge(0.56, 125, 3, brush.far, 0.28);
  },

  near(brush: Brush): void {
    brush.ridge(0.66, 80, 8, brush.near, 0.34);
  },
};
