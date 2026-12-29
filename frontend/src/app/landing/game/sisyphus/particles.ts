import { Row } from './hill';
import { Obstacle } from './obstacles';
import { WATER_LIGHT } from './water';
import { Context, LIGHT, circle, outline, polygon, strokeLines } from './sketch';

interface Particle {
  kind: 'dust' | 'drop' | 'shard';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  age: number;
  life: number;
}

export class Particles {
  private particles: Particle[] = [];

  constructor(private readonly context: Context) {}

  clear(): void {
    this.particles = [];
  }

  burst(
    kind: 'dust' | 'drop',
    x: number,
    y: number,
    spread: number,
    count: number,
    force: number,
    push = 0,
  ): void {
    const upward = kind === 'drop' ? 1.35 : 0.6;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind,
        x: x + (Math.random() - 0.5) * spread,
        y,
        vx: (Math.random() - 0.4) * force + push,
        vy: -(0.3 + Math.random() * 0.7) * force * upward,
        size: 1.2 + Math.random() * 2.2,
        angle: 0,
        age: 0,
        life: 0.4 + Math.random() * 0.35,
      });
    }
  }

  shatter({ x, kind, width, height }: Obstacle, ground: number, push: number): void {
    const count = kind === 'stone' ? 7 : 16;
    const speed = Math.max(push, 300);
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'shard',
        x: x + (Math.random() - 0.5) * width,
        y: ground - Math.random() * height,
        vx: speed * (0.35 + Math.random() * 0.75),
        vy: -120 - Math.random() * 330,
        size: 5 + Math.random() * (kind === 'stone' ? 6 : 11),
        angle: Math.random() * 6,
        age: 0,
        life: 0.7 + Math.random() * 0.4,
      });
    }
  }

  draw(surface: Row, seconds: number): void {
    const { context } = this;
    this.particles = this.particles.filter(({ age, life }) => age < life);
    for (const particle of this.particles) {
      particle.age += seconds;
      particle.vy += (particle.kind === 'dust' ? 260 : 900) * seconds;
      particle.x += particle.vx * seconds;
      particle.y += particle.vy * seconds;
      const floor = surface(particle.x) - particle.size;
      if (particle.kind === 'drop' && particle.y > floor && particle.vy > 0) {
        particle.age = particle.life;
        continue;
      }
      if (particle.y > floor && particle.vy > 0) {
        particle.y = floor;
        particle.vy *= -0.35;
      }
      const { x, y, size } = particle;
      const left = Math.max(0, 1 - particle.age / particle.life);
      if (particle.kind === 'shard') {
        particle.angle += seconds * 7;
        context.save();
        context.globalAlpha = Math.min(1, left * 2.5);
        context.translate(x, y);
        context.rotate(particle.angle);
        outline(
          context,
          polygon([
            [-size, -size * 0.4],
            [-size * 0.1, -size * 0.9],
            [size, -size * 0.1],
            [size * 0.3, size * 0.8],
          ]),
          1.2,
        );
        context.restore();
      } else if (particle.kind === 'drop') {
        context.globalAlpha = Math.min(1, left * 2);
        context.strokeStyle = WATER_LIGHT;
        context.lineWidth = size * 1.5;
        strokeLines(context, [
          [
            [x, y],
            [x - particle.vx * 0.012, y - particle.vy * 0.012],
          ],
        ]);
      } else {
        context.globalAlpha = left * 0.6;
        context.fillStyle = LIGHT;
        context.fill(circle(x, y, size));
      }
    }
    context.globalAlpha = 1;
  }
}
