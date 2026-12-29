import { Brush } from './brush';

export interface Place {
  sea?: boolean;
  far(brush: Brush): void;
  near(brush: Brush): void;
}
