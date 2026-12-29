import { METERS_PER_PLACE, PLACES, spansAt } from './landscape';
import { UNITS_PER_METER } from '../run';

const VIEW = { width: 1400, anchor: 500 };
const DRIFT = 0.1;

const spans = (meters: number) => spansAt(meters * UNITS_PER_METER, DRIFT, VIEW);
const placeBehindRunner = (meters: number) =>
  spans(meters).find(({ left, right }) => left <= VIEW.anchor && right > VIEW.anchor)?.place;

describe('Landscape', () => {
  it('brings Sisyphus to the next place on schedule and starts over after the last one', () => {
    const seen = [...PLACES, PLACES[0]].map((_, i) =>
      placeBehindRunner((i + 0.5) * METERS_PER_PLACE),
    );
    expect(seen).toEqual([...PLACES, PLACES[0]]);
  });

  it('starts among the hills, even during the push uphill', () => {
    expect(placeBehindRunner(-1)).toBe(PLACES[0]);
    expect(spans(-1)[0].left).toBeLessThan(0);
  });

  it('joins neighbouring places without gaps', () => {
    for (let meters = 0; meters < METERS_PER_PLACE * (PLACES.length + 1); meters += 20) {
      const visible = spans(meters);
      expect(visible[0].left).toBeLessThanOrEqual(0);
      expect(visible[visible.length - 1].right).toBeGreaterThanOrEqual(VIEW.width);
      visible.slice(1).forEach(({ left }, i) => expect(left).toBeCloseTo(visible[i].right));
    }
  });
});
