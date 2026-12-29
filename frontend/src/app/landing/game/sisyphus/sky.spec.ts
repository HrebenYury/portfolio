import { CYCLE_SECONDS, Sky } from './sky';

function pass(sky: Sky, seconds: number): void {
  for (let t = 0; t < seconds; t += 0.05) sky.advance(0.05);
}

describe('Sky', () => {
  it('goes from night to a coloured sky and back', () => {
    const sky = new Sky();
    expect(sky.dusk).toBe(0);
    pass(sky, CYCLE_SECONDS / 2);
    expect(sky.dusk).toBe(1);
    pass(sky, CYCLE_SECONDS / 2);
    expect(sky.dusk).toBe(0);
  });

  it('starts dry, rains for a while and clears up', () => {
    const sky = new Sky(() => 0.5);
    pass(sky, 58);
    expect(sky.rain).toBe(0);
    pass(sky, 10);
    expect(sky.rain).toBe(1);
    pass(sky, 15);
    expect(sky.rain).toBe(0);
  });
});
