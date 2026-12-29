import { UNITS_PER_METER } from '../run';
import { Context } from '../sketch';
import { Brush, FOOT, Stretch } from './brush';
import { Place } from './place';
import { aegean } from './places/aegean';
import { athens } from './places/athens';
import { crete } from './places/crete';
import { delphi } from './places/delphi';
import { garden } from './places/garden';
import { hills } from './places/hills';
import { olympus } from './places/olympus';
import { rhodes } from './places/rhodes';
import { troy } from './places/troy';
import { underworld } from './places/underworld';
import { volcano } from './places/volcano';

export const METERS_PER_PLACE = 300;
export const PLACES: readonly Place[] = [
  hills,
  olympus,
  athens,
  aegean,
  crete,
  rhodes,
  troy,
  delphi,
  garden,
  volcano,
  underworld,
];

const PLACE_LENGTH = METERS_PER_PLACE * UNITS_PER_METER;
const FAR_DRIFT = 0.1;
const NEAR_DRIFT = 0.16;

interface View {
  width: number;
  anchor: number;
}

export interface Span extends Stretch {
  place: Place;
}

export function spansAt(x: number, drift: number, { width, anchor }: View): Span[] {
  const length = PLACE_LENGTH * drift;
  const spans: Span[] = [];
  const first = Math.max(0, Math.floor((x * drift - anchor - FOOT) / length));
  for (let stage = first; ; stage++) {
    const start = anchor + stage * length - x * drift;
    if (start > width + FOOT) return spans;
    spans.push({
      place: PLACES[stage % PLACES.length],
      start,
      left: stage ? start : -width,
      right: start + length,
    });
  }
}

export class Landscape {
  private readonly brush: Brush;

  constructor(context: Context, width: number, height: number, anchor: number) {
    this.brush = new Brush(context, width, height, anchor);
  }

  draw(x: number, far: string, near: string): void {
    const { brush } = this;
    brush.far = far;
    brush.near = near;
    brush.travelled = x;
    for (const span of this.seaFirst(x, FAR_DRIFT)) {
      brush.span = span;
      span.place.far(brush);
    }
    for (const span of this.seaFirst(x, NEAR_DRIFT)) {
      brush.span = span;
      span.place.near(brush);
    }
  }

  private seaFirst(x: number, drift: number): Span[] {
    const spans = spansAt(x, drift, this.brush);
    return [...spans.filter(({ place }) => place.sea), ...spans.filter(({ place }) => !place.sea)];
  }
}
