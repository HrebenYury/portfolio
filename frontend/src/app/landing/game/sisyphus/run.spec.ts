import { Course, ObstacleKind, createObstacle } from './obstacles';
import { BOULDER_RADIUS, Run } from './run';

const FRAME = 1 / 60;
const SKIP_INTRO = 10;

function sequence(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

function runInto(...obstacles: [ObstacleKind, number][]): Run {
  const run = new Run(900, SKIP_INTRO);
  run.course = new Course(1e9, sequence(1));
  run.course.obstacles.push(...obstacles.map(([kind, x]) => createObstacle(kind, x)));
  return run;
}

function advance(run: Run, seconds: number): void {
  for (let t = 0; t < seconds && !run.crash; t += FRAME) run.update(FRAME);
}

function advanceTo(run: Run, x: number): void {
  while (run.x < x && !run.crash) run.update(FRAME);
}

function copy(run: Run): Run {
  const twin: Run = Object.assign(Object.create(Run.prototype), run);
  twin.course = new Course(1e9, () => 0.5);
  twin.course.obstacles.push(...run.course.obstacles.map((obstacle) => ({ ...obstacle })));
  return twin;
}

type Action = 'run' | 'jump' | 'duck';
const ACTIONS: Action[] = ['run', 'jump', 'duck'];
const ACTION_SECONDS = 0.15;

function perform(run: Run, action: Action): void {
  run.duck(action === 'duck');
  if (action === 'jump') run.jump();
  advance(run, ACTION_SECONDS);
}

function staysClean(run: Run, depth: number): boolean {
  if (run.crash || run.danger) return false;
  if (depth === 0) return true;
  return ACTIONS.some((action) => {
    const twin = copy(run);
    perform(twin, action);
    return staysClean(twin, depth - 1);
  });
}

function playWell(run: Run, seconds: number): void {
  while (run.time < seconds && !run.crash && !run.danger) {
    const action = ACTIONS.find((candidate) => {
      const twin = copy(run);
      perform(twin, candidate);
      return staysClean(twin, 9);
    });
    perform(run, action ?? 'run');
  }
}

describe('Run', () => {
  it('opens with Sisyphus pushing, slipping and fleeing', () => {
    const run = new Run(900);
    const moves = new Set<string>();
    for (let t = 0; t < 1.8; t += FRAME) {
      moves.add(run.move);
      run.update(FRAME);
    }
    expect([...moves]).toEqual(['push', 'slip', 'run']);
  });

  it.each([
    ['desktop', 900],
    ['phone', 520],
  ])('always leaves a clean way through on a %s screen', (_, ahead) => {
    for (let seed = 1; seed <= 12; seed++) {
      const run = new Run(ahead, SKIP_INTRO, sequence(seed));
      playWell(run, 90);
      expect(run.crash ?? run.danger, `seed ${seed}, ${run.meters} m`).toBe(0);
    }
  });

  it.each(['stone', 'pool', 'snake'] as const)('forgives one %s and ends on the second', (kind) => {
    const run = runInto([kind, 600], [kind, 1500]);
    const calmGap = 330;
    advanceTo(run, 1100);
    expect(run.crash).toBeNull();
    expect(run.gap).toBeLessThan(calmGap);
    advance(run, 5);
    expect(run.crash?.x).toBe(1500);
    expect(run.caught).toBe(true);
  });

  it.each([
    ['stone', 'trip'],
    ['pool', 'wade'],
    ['snake', 'bitten'],
  ] as const)('reacts to a %s with its own move', (kind, move) => {
    const run = runInto([kind, 600]);
    advanceTo(run, 600);
    expect(run.move).toBe(move);
    advance(run, 2);
    expect(run.move).toBe('run');
  });

  it.each(['stone', 'pool', 'snake'] as const)(
    'cannot jump until he recovers from a %s',
    (kind) => {
      const run = runInto([kind, 600]);
      while (!run.danger) run.update(FRAME);
      while (run.stumble) {
        run.jump();
        run.update(FRAME);
        if (run.stumble) expect(run.lift).toBe(0);
      }
      run.jump();
      advance(run, 0.1);
      expect(run.lift).toBeGreaterThan(0);
    },
  );

  it.each(['stone', 'pool', 'snake'] as const)('keeps the pace through a %s', (kind) => {
    const run = runInto([kind, 1200]);
    advanceTo(run, 1000);
    const pace = run.speed;
    while (run.x < 1700) {
      run.update(FRAME);
      expect(run.speed).toBeGreaterThanOrEqual(pace);
    }
    expect(run.danger).toBeGreaterThan(0);
  });

  it('lets the boulder fall behind again after a clean stretch', () => {
    const run = runInto(['stone', 600]);
    advance(run, 16);
    expect(run.danger).toBe(0);
    expect(run.gap).toBeGreaterThan(330);
  });

  it.each(['crag', 'bats'] as const)('ends at once on a %s', (kind) => {
    const run = runInto([kind, 600]);
    advance(run, 5);
    expect(run.crash?.kind).toBe(kind);
    expect(run.caught).toBe(false);
  });

  it.each([
    ['crag', true],
    ['bats', false],
  ] as const)('checks whether a double jump clears the %s', (kind, clearable) => {
    const clears = (jumps: number): boolean => {
      for (let start = 300; start < 600; start += 10) {
        const run = runInto([kind, 600]);
        advanceTo(run, start);
        run.jump();
        advance(run, 0.3);
        if (jumps > 1) run.jump();
        advance(run, 1.5);
        if (!run.crash) return true;
      }
      return false;
    };
    expect(clears(1)).toBe(false);
    expect(clears(2)).toBe(clearable);
  });

  it('clears a snake with one jump and room to spare', () => {
    const starts = Array.from({ length: 40 }, (_, i) => 380 + i * 5).filter((start) => {
      const run = runInto(['snake', 600]);
      advanceTo(run, start);
      run.jump();
      advanceTo(run, 750);
      return !run.danger;
    });
    expect(starts.length * 5).toBeGreaterThan(120);
  });

  it.each([
    ['stone', 1],
    ['crag', 2],
  ] as const)('lets Sisyphus land on a %s, hop off and run on', (kind, jumps) => {
    let landed = 0;
    for (let start = 250; start < 600; start += 5) {
      const run = runInto([kind, 600]);
      advanceTo(run, start);
      run.jump();
      advance(run, 0.25);
      if (jumps > 1) run.jump();
      while (run.x < 750 && !run.crash && !(run.lift > 0 && run.move === 'run')) run.update(FRAME);
      if (run.crash || run.x >= 750) continue;
      landed++;
      const moves = new Set<string>();
      while (run.x < 1200 && !run.crash) {
        moves.add(run.move);
        run.update(FRAME);
      }
      expect([...moves]).toEqual(['run', 'jump']);
      expect(run.crash).toBeNull();
      expect(run.danger).toBe(0);
      expect(run.lift).toBe(0);
    }
    expect(landed).toBeGreaterThan(5);
  });

  it('kills a snake with a jump from above and bounces off', () => {
    const run = runInto(['snake', 600]);
    advanceTo(run, 330);
    run.jump();
    const [snake] = run.course.obstacles;
    while (run.x < 700 && !snake.stomped) run.update(FRAME);
    expect(snake.stomped).toBe(true);
    const { lift } = run;
    advance(run, 0.1);
    expect(run.lift).toBeGreaterThan(lift);
    advance(run, 2);
    expect(run.danger).toBe(0);
    expect(run.crash).toBeNull();
    expect(run.move).toBe('run');
  });

  it('still gets bitten when he runs into a snake', () => {
    const run = runInto(['snake', 600]);
    advanceTo(run, 650);
    expect(run.course.obstacles[0].stomped).toBe(false);
    expect(run.danger).toBeGreaterThan(0);
  });

  it('lets Sisyphus slide under bats', () => {
    const run = runInto(['bats', 600]);
    run.duck(true);
    advanceTo(run, 900);
    expect(run.crash).toBeNull();
    expect(run.danger).toBe(0);
  });

  it.each([
    ['stone', 'crushed'],
    ['snake', 'crushed'],
    ['pool', 'drowned'],
    ['crag', 'felled'],
    ['bats', 'taken'],
  ] as const)('gives losing to a %s its own ending: %s', (kind, ending) => {
    const run = runInto([kind, 600], [kind, 1500]);
    advance(run, 5);
    expect(run.ending).toBe(ending);
    expect(run.settled).toBe(false);
    for (let t = 0; t < 2; t += FRAME) run.update(FRAME);
    expect(run.settled).toBe(true);
    expect(run.boulderX - run.bodyX).toBeGreaterThan(BOULDER_RADIUS);
  });

  it('breaks obstacles once the boulder reaches them', () => {
    const run = runInto(['stone', 600]);
    advanceTo(run, 650);
    expect(run.course.obstacles[0].broken).toBe(false);
    advanceTo(run, 1000);
    expect(run.course.obstacles[0].broken).toBe(true);
  });
});
