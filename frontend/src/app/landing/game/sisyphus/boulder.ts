import { Row, slopeAt } from './hill';
import { BOULDER_RADIUS } from './run';
import { clamp, mix, scatter, smooth } from './maths';
import { Context, light } from './sketch';

const SIZE = 288;
const EDGE_STEPS = 360;
const MARGIN = 1.02;
const RELIEF = 0.05;
const LIGHT_FROM = [0.5, -0.64, 0.58] as const;

function hashed(x: number, y: number, z: number): number {
  let hash = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177);
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967295;
}

function noise(x: number, y: number, z: number): number {
  const [ix, iy, iz] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [fx, fy, fz] = [smooth(x - ix), smooth(y - iy), smooth(z - iz)];
  const corner = (dx: number, dy: number, dz: number): number => hashed(ix + dx, iy + dy, iz + dz);
  const near = mix(
    mix(corner(0, 0, 0), corner(1, 0, 0), fx),
    mix(corner(0, 1, 0), corner(1, 1, 0), fx),
    fy,
  );
  const far = mix(
    mix(corner(0, 0, 1), corner(1, 0, 1), fx),
    mix(corner(0, 1, 1), corner(1, 1, 1), fx),
    fy,
  );
  return mix(near, far, fz);
}

function layered(x: number, y: number, z: number, octaves: number): number {
  let sum = 0;
  let share = 0.5;
  let scale = 1;
  for (let i = 0; i < octaves; i++) {
    sum += noise(x * scale + i * 17, y * scale, z * scale) * share;
    share *= 0.5;
    scale *= 2.1;
  }
  return sum;
}

function heightAt(x: number, y: number, z: number): number {
  const bend = layered(x * 3 + 5, y * 3 + 5, z * 3 + 5, 3) * 0.7;
  const crack = Math.abs(noise(x * 1.5 + bend + 40, y * 1.5 + bend + 40, z * 1.5 + 40) - 0.5);
  const grain = layered(x * 14, y * 14, z * 14, 2) * 0.05;
  return 0.6 - Math.max(0, 1 - crack / 0.014) * 0.35 + grain;
}

const EDGE = (() => {
  const raw = Array.from({ length: EDGE_STEPS }, (_, i) => {
    const angle = (i / EDGE_STEPS) * Math.PI * 2;
    const [x, y] = [Math.cos(angle), Math.sin(angle)];
    return noise(x * 1.5 + 8, y * 1.5 + 8, 3) * 0.008;
  });
  const highest = Math.max(...raw);
  return raw.map((value) => 1 + value - highest);
})();

const SUPPORT = EDGE.map((_, i) => {
  let furthest = 0;
  for (let step = -60; step <= 60; step++) {
    const reach = EDGE[(i + step + EDGE_STEPS) % EDGE_STEPS];
    furthest = Math.max(furthest, reach * Math.cos((step * Math.PI * 2) / EDGE_STEPS));
  }
  return furthest;
});

function around(values: readonly number[], angle: number): number {
  const at = (((angle / (Math.PI * 2)) % 1) + 1) * EDGE_STEPS;
  const i = Math.floor(at);
  return mix(values[i % EDGE_STEPS], values[(i + 1) % EDGE_STEPS], at - i);
}

export function edgeAt(angle: number): number {
  return around(EDGE, angle);
}

function supportAt(angle: number): number {
  return around(SUPPORT, angle);
}

interface Rock {
  canvas: HTMLCanvasElement;
  context: Context;
  pixels: ImageData;
  places: Uint32Array;
  normals: Float32Array;
  shades: Float32Array;
}

let carved: Rock | null = null;

function carve(): Rock | null {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext('2d');
  if (!context) return null;

  const heights = new Float32Array(SIZE * SIZE);
  const spots: [number, number, number, number][] = [];
  for (let row = 0; row < SIZE; row++) {
    for (let column = 0; column < SIZE; column++) {
      const px = (((column + 0.5) / SIZE) * 2 - 1) * MARGIN;
      const py = (((row + 0.5) / SIZE) * 2 - 1) * MARGIN;
      const edge = edgeAt(Math.atan2(py, px));
      const [x, y] = [px / edge, py / edge];
      const distance = Math.hypot(x, y);
      const shrink = Math.min(1, 0.999 / (distance || 1));
      const z = Math.sqrt(Math.max(0, 1 - (distance * shrink) ** 2));
      const i = row * SIZE + column;
      if (distance < 1.05) heights[i] = heightAt(x * shrink, y * shrink, z);
      if (distance < 1) spots.push([i, x, y, z]);
    }
  }

  const pixels = context.createImageData(SIZE, SIZE);
  const places = new Uint32Array(spots.length);
  const normals = new Float32Array(spots.length * 3);
  const shades = new Float32Array(spots.length);
  spots.forEach(([i, x, y, z], n) => {
    const steep = (RELIEF * SIZE) / 4;
    const soften = 0.3 + 0.7 * z;
    const nx = x - (heights[i + 1] - heights[i - 1]) * steep * soften;
    const ny = y - (heights[i + SIZE] - heights[i - SIZE]) * steep * soften;
    const nz = z + 0.12;
    const length = Math.hypot(nx, ny, nz);
    places[n] = i * 4;
    normals.set([nx / length, ny / length, nz / length], n * 3);
    shades[n] = mix(0.55, 1.12, clamp(heights[i] * 1.2)) * (0.93 + scatter(i) * 0.12);
    const rim = (1 - Math.hypot(x, y)) * (SIZE / 2);
    pixels.data[i * 4 + 3] = Math.min(1, rim + 0.25) * 255;
  });
  return { canvas, context, pixels, places, normals, shades };
}

function lightUp({ context, pixels, places, normals, shades }: Rock, angle: number): void {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const lx = LIGHT_FROM[0] * cos + LIGHT_FROM[1] * sin;
  const ly = LIGHT_FROM[1] * cos - LIGHT_FROM[0] * sin;
  const lz = LIGHT_FROM[2];
  const side = Math.hypot(LIGHT_FROM[0], LIGHT_FROM[1]);
  const { data } = pixels;
  for (let n = 0; n < places.length; n++) {
    const across = normals[n * 3] * lx + normals[n * 3 + 1] * ly;
    const depth = normals[n * 3 + 2];
    const facing = Math.max(0, across + depth * lz);
    const rim = Math.max(0, across / side) * (1 - depth) ** 2;
    const bright = (7 + facing * 34 + rim * 300) * shades[n];
    const i = places[n];
    data[i] = bright;
    data[i + 1] = bright;
    data[i + 2] = bright * 0.985;
  }
  context.putImageData(pixels, 0, 0);
}

export function boulderCenter(x: number, row: Row): number {
  const slope = slopeAt(x);
  const down = Math.PI / 2 - Math.atan(slope) - x / BOULDER_RADIUS;
  return row(x) - BOULDER_RADIUS * supportAt(down) * Math.sqrt(1 + slope * slope) + 2;
}

export function drawBoulder(
  context: Context,
  x: number,
  y: number,
  radius: number,
  angle: number,
): void {
  carved ??= carve();
  if (!carved) return;
  lightUp(carved, angle);
  const half = radius * MARGIN;
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  const outline = new Path2D();
  for (let i = 0; i < EDGE_STEPS; i += 2) {
    const at = (i / EDGE_STEPS) * Math.PI * 2;
    outline.lineTo(Math.cos(at) * EDGE[i] * radius, Math.sin(at) * EDGE[i] * radius);
  }
  outline.closePath();
  context.drawImage(carved.canvas, -half, -half, half * 2, half * 2);
  context.strokeStyle = light(0.8);
  context.lineWidth = 2.4;
  context.stroke(outline);
  context.restore();
}
