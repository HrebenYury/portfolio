import { clamp, mix, scatter, smooth } from './maths';
import { Context, circle, strokeLines } from './sketch';

export const CYCLE_SECONDS = 120;

const DISC_RADIUS = 74;
const MOON_TOP = 180;
const SUN_TOP = 225;
const STARS = 46;
const CLOUDS = 5;
const DROPS = 210;
const FALL_HEIGHT = 780;
const FALL_SPEED = 1050;
const WIND = 150;
const SPLASH_HEIGHT = 46;

type Colour = readonly [number, number, number, number];

const FAR_NIGHT: Colour = [40, 40, 40, 0.6];
const NEAR_NIGHT: Colour = [20, 20, 20, 0.8];

interface Palette {
  readonly at: number;
  readonly top: Colour;
  readonly horizon: Colour;
  readonly far: Colour;
  readonly near: Colour;
  readonly cloud: Colour;
  readonly sun: Colour;
}

const PALETTES: readonly Palette[] = [
  {
    at: 0.24,
    top: [62, 38, 112, 1],
    horizon: [170, 84, 156, 1],
    far: [70, 46, 98, 1],
    near: [38, 26, 60, 1],
    cloud: [134, 88, 158, 1],
    sun: [255, 170, 150, 1],
  },
  {
    at: 0.4,
    top: [122, 56, 134, 1],
    horizon: [250, 142, 160, 1],
    far: [128, 66, 116, 1],
    near: [68, 36, 76, 1],
    cloud: [240, 154, 180, 1],
    sun: [255, 214, 170, 1],
  },
  {
    at: 0.54,
    top: [138, 46, 98, 1],
    horizon: [255, 146, 92, 1],
    far: [132, 52, 82, 1],
    near: [70, 28, 54, 1],
    cloud: [250, 142, 128, 1],
    sun: [255, 204, 122, 1],
  },
  {
    at: 0.67,
    top: [92, 14, 34, 1],
    horizon: [226, 50, 38, 1],
    far: [104, 20, 34, 1],
    near: [52, 12, 24, 1],
    cloud: [172, 40, 50, 1],
    sun: [255, 98, 62, 1],
  },
  {
    at: 0.77,
    top: [48, 24, 84, 1],
    horizon: [128, 38, 88, 1],
    far: [58, 28, 68, 1],
    near: [30, 16, 40, 1],
    cloud: [96, 46, 98, 1],
    sun: [226, 62, 62, 1],
  },
];

function ramp(from: number, to: number, value: number): number {
  return smooth((value - from) / (to - from));
}

function wrap(value: number, size: number): number {
  return ((value % size) + size) % size;
}

function between(a: Colour, b: Colour, t: number): Colour {
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t)];
}

function css([red, green, blue, alpha]: Colour, strength = 1): string {
  return `rgb(${red} ${green} ${blue} / ${alpha * strength})`;
}

export class Sky {
  clock = 0;
  rain = 0;
  private raining = false;
  private changesIn: number;

  constructor(private readonly random: () => number = Math.random) {
    this.changesIn = 40 + random() * 40;
  }

  get dusk(): number {
    return ramp(-0.3, 0.2, this.sunHeight);
  }

  get farRidge(): string {
    return css(between(FAR_NIGHT, this.tint('far'), this.dusk * (1 - this.rain * 0.5)));
  }

  get nearRidge(): string {
    return css(between(NEAR_NIGHT, this.tint('near'), this.dusk * (1 - this.rain * 0.5)));
  }

  private tint(part: Exclude<keyof Palette, 'at'>): Colour {
    const phase = wrap(this.clock / CYCLE_SECONDS, 1);
    const next = PALETTES.findIndex(({ at }) => at > phase);
    if (next === 0) return PALETTES[0][part];
    if (next < 0) return PALETTES[PALETTES.length - 1][part];
    const [a, b] = [PALETTES[next - 1], PALETTES[next]];
    return between(a[part], b[part], ramp(a.at, b.at, phase));
  }

  private get sunHeight(): number {
    return -Math.cos((this.clock / CYCLE_SECONDS) * Math.PI * 2);
  }

  advance(seconds: number): void {
    this.clock += seconds;
    this.changesIn -= seconds;
    if (this.changesIn <= 0) {
      this.raining = !this.raining;
      this.changesIn = this.raining ? 11 + this.random() * 7 : 70 + this.random() * 60;
    }
    const step = seconds / 2.5;
    this.rain = clamp(this.rain + (this.raining ? step : -step));
  }

  draw(context: Context, width: number, height: number): void {
    this.air(context, width, height);
    this.stars(context, width);
    const phase = this.clock / CYCLE_SECONDS;
    this.moon(context, width, height, (wrap(phase + 0.5, 1) - 0.2) / 0.6);
    this.sun(context, width, height, (wrap(phase, 1) - 0.2) / 0.6);
    this.clouds(context, width);
  }

  rainfall(context: Context, left: number, width: number, surface: (x: number) => number): void {
    if (!this.rain) return;
    const span = width + 160;
    const drops: [number, number][][] = [];
    const splashes: [number, number][][] = [];
    for (let i = 0; i < DROPS * this.rain; i++) {
      const travelled =
        scatter(i) * FALL_HEIGHT + this.clock * FALL_SPEED * mix(0.85, 1.15, scatter(i + 0.4));
      const fall = Math.floor(travelled / FALL_HEIGHT);
      const above = FALL_HEIGHT - (travelled % FALL_HEIGHT);
      const lane = scatter(i + fall * 0.37 + 0.2) * span;
      const x = left - 80 + wrap(lane - left, span);
      const ground = surface(x);
      if (above > SPLASH_HEIGHT) {
        const slant = WIND / FALL_SPEED;
        const y = ground - above + SPLASH_HEIGHT;
        const length = 20 + scatter(i + 0.7) * 16;
        const at = x + (above - SPLASH_HEIGHT) * slant;
        drops.push([
          [at, y],
          [at + length * slant, y - length],
        ]);
      } else {
        const spread = 1 - above / SPLASH_HEIGHT;
        const hop = Math.sin(spread * Math.PI) * 7;
        for (const side of [-1, 1]) {
          const at = x + side * (2 + spread * 8);
          splashes.push([
            [at, ground - 2 - hop],
            [at + side * 2.5, ground - 4 - hop],
          ]);
        }
      }
    }
    context.strokeStyle = 'rgb(178 214 236 / 0.42)';
    context.lineWidth = 1.7;
    strokeLines(context, drops);
    context.strokeStyle = 'rgb(200 228 244 / 0.6)';
    context.lineWidth = 2;
    strokeLines(context, splashes);
  }

  private air(context: Context, width: number, height: number): void {
    const layers: [number, Colour, Colour][] = [
      [this.dusk, this.tint('top'), this.tint('horizon')],
      [this.rain * mix(0.35, 0.6, this.dusk), [44, 42, 60, 1], [88, 76, 96, 1]],
    ];
    for (const [strength, top, horizon] of layers) {
      if (strength < 0.01) continue;
      const gradient = context.createLinearGradient(0, 0, 0, height * 0.72);
      gradient.addColorStop(0, css(top, 0.6 * strength));
      gradient.addColorStop(0.35, css(top, 0.9 * strength));
      gradient.addColorStop(1, css(horizon, 0.95 * strength));
      context.fillStyle = gradient;
      context.fillRect(0, 0, width, height);
    }
  }

  private stars(context: Context, width: number): void {
    const strength = (1 - this.dusk) ** 2 * (1 - this.rain);
    if (strength < 0.01) return;
    for (let i = 0; i < STARS; i++) {
      const glow = 0.45 + 0.25 * Math.sin(this.clock * 0.8 + i * 2.4);
      context.fillStyle = `rgb(244 244 242 / ${glow * strength})`;
      context.fill(
        circle(scatter(i + 0.1) * width, 70 + scatter(i + 0.5) * 250, 0.9 + scatter(i + 0.8) * 1.1),
      );
    }
  }

  private place(width: number, height: number, t: number, top: number): [number, number, number] {
    const middle = width < 1000 ? width - 90 : width * 0.82;
    const x = middle + (0.5 - t) * Math.min(260, width * 0.2);
    const y = top + (1 - Math.sin(t * Math.PI)) * (height * 0.62 - top);
    return [x, y, ramp(0, 0.2, t) * ramp(1, 0.8, t) * (1 - this.rain * 0.75)];
  }

  private halo(
    context: Context,
    x: number,
    y: number,
    width: number,
    height: number,
    [inner, middle]: readonly [string, string],
  ): void {
    const glow = context.createRadialGradient(x, y, 30, x, y, 430);
    glow.addColorStop(0, `rgb(${inner} / 0.5)`);
    glow.addColorStop(0.3, `rgb(${middle} / 0.24)`);
    glow.addColorStop(1, `rgb(${middle} / 0)`);
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);
  }

  private moon(context: Context, width: number, height: number, t: number): void {
    if (t <= 0 || t >= 1) return;
    const [x, y, alpha] = this.place(width, height, t, MOON_TOP);
    context.save();
    context.globalAlpha = alpha;
    this.halo(context, x, y, width, height, ['225 225 221', '170 170 166']);
    context.fillStyle = '#ecece9';
    context.fill(circle(x, y, DISC_RADIUS));
    context.fillStyle = 'rgb(150 150 147 / 0.35)';
    context.fill(circle(x - 22, y - 18, 15));
    context.fill(circle(x + 18, y + 12, 20));
    context.fill(circle(x - 14, y + 30, 9));
    context.fill(circle(x + 30, y - 30, 8));
    context.restore();
  }

  private sun(context: Context, width: number, height: number, t: number): void {
    if (t <= 0 || t >= 1) return;
    const [x, y, alpha] = this.place(width, height, t, SUN_TOP);
    context.save();
    context.globalAlpha = alpha;
    this.halo(context, x, y, width, height, ['255 190 150', '255 130 110']);
    context.fillStyle = css(this.tint('sun'));
    context.fill(circle(x, y, DISC_RADIUS * 0.86));
    context.restore();
  }

  private clouds(context: Context, width: number): void {
    const strength = Math.max(this.dusk * 0.85, this.rain * 0.8);
    if (strength < 0.01) return;
    const dry = between([84, 88, 94, 1], this.tint('cloud'), this.dusk);
    const wet = between([52, 56, 62, 1], [112, 92, 112, 1], this.dusk);
    context.fillStyle = css(between(dry, wet, this.rain), strength);
    const span = width + 460;
    for (let i = 0; i < CLOUDS; i++) {
      const size = 0.75 + scatter(i + 0.3) * 0.6;
      const drift = this.clock * (7 + scatter(i + 0.6) * 7);
      const x = wrap(((i + scatter(i) * 0.6) / CLOUDS) * span - drift, span) - 230;
      const y = 118 + scatter(i + 0.9) * 110;
      const cloud = new Path2D();
      for (const [dx, dy, rx, ry] of [
        [0, 0, 92, 22],
        [-36, -16, 38, 27],
        [12, -26, 46, 36],
        [54, -10, 32, 22],
      ]) {
        cloud.moveTo(x + (dx + rx) * size, y + dy * size);
        cloud.ellipse(x + dx * size, y + dy * size, rx * size, ry * size, 0, 0, Math.PI * 2);
      }
      context.fill(cloud);
    }
  }
}
