import { Obstacle, ROCK, sideOf } from './obstacles';
import { Context, LIGHT, outline, polygon, strokeLines } from './sketch';

const CRAG_LINES = [
  [
    [0.09, -0.94],
    [0.13, -0.6],
    [0.03, -0.35],
    [0.12, 0],
  ],
  [
    [-0.25, -0.71],
    [-0.17, -0.45],
    [-0.27, -0.22],
  ],
  [
    [0.19, -0.5],
    [0.33, -0.02],
  ],
  [
    [0.1, -0.36],
    [0.22, -0.02],
  ],
] as const;

const STONE_LINES = [
  [
    [0.09, -0.94],
    [0.05, -0.4],
    [0.14, 0],
  ],
  [
    [0.2, -0.5],
    [0.33, -0.02],
  ],
] as const;

export function drawRock(context: Context, obstacle: Obstacle): void {
  const { width, height } = obstacle;
  const side = sideOf(obstacle);
  const at = ([px, py]: readonly [number, number]): [number, number] => [
    px * width * side,
    py * height,
  ];
  outline(context, polygon(ROCK.map(at)), 1.6);
  context.strokeStyle = LIGHT;
  context.lineWidth = 2;
  const lines = height > 60 ? CRAG_LINES : STONE_LINES;
  strokeLines(
    context,
    lines.map((line) => line.map(at)),
  );
}
