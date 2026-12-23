import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { Sections } from '../../landing/sections';
import { FRAGMENT, VERTEX } from './backdrop.shader';

const FRAME_MS = 1000 / 30;
const CALM_LIGHT = 0.6;

@Component({
  selector: 'app-backdrop',
  template: `<canvas #canvas></canvas>`,
  styleUrl: './backdrop.scss',
  host: { 'aria-hidden': 'true' },
})
export class Backdrop {
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly router = inject(Router);
  private readonly sections = inject(Sections);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => this.start(this.canvas().nativeElement));
  }

  private start(canvas: HTMLCanvasElement): void {
    if (!('WebGLRenderingContext' in window)) return;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false });
    const program = gl && createProgram(gl);
    if (!gl || !program) return;

    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, 'corner');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const [size, time, light, pointer] = ['size', 'time', 'light', 'pointer'].map(uniform);

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const target = { x: 0.72, y: 0.3 };
    const current = { ...target };
    let lightNow = this.light();
    let last = 0;
    let drawn = 0;
    let frame = 0;

    const draw = (now: number) => {
      const ease = still ? 1 : 1 - Math.exp(-(now - drawn) / 400);
      drawn = now;
      lightNow += (this.light() - lightNow) * ease;
      current.x += (target.x - current.x) * ease;
      current.y += (target.y - current.y) * ease;

      const { clientWidth, clientHeight } = canvas;
      if (canvas.width !== clientWidth || canvas.height !== clientHeight) {
        canvas.width = clientWidth;
        canvas.height = clientHeight;
        gl.viewport(0, 0, clientWidth, clientHeight);
      }
      gl.uniform2f(size, canvas.width, canvas.height);
      gl.uniform1f(time, still ? 20 : 20 + now / 1000);
      gl.uniform1f(light, lightNow);
      gl.uniform2f(pointer, current.x, current.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (now - last < FRAME_MS - 2) return;
      last = now;
      draw(now);
    };

    const listeners = new AbortController();
    const options = { signal: listeners.signal, passive: true };
    let routes: { unsubscribe(): void } | undefined;
    if (still) {
      const redraw = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(draw);
      };
      redraw();
      window.addEventListener('resize', redraw, options);
      window.addEventListener('scroll', redraw, options);
      routes = this.router.events.subscribe(redraw);
    } else {
      const follow = (event: PointerEvent) => {
        target.x = event.clientX / window.innerWidth;
        target.y = event.clientY / window.innerHeight;
      };
      window.addEventListener('pointermove', follow, options);
      window.addEventListener('pointerdown', follow, options);
      frame = requestAnimationFrame(loop);
    }

    this.destroyRef.onDestroy(() => {
      listeners.abort();
      routes?.unsubscribe();
      cancelAnimationFrame(frame);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    });
  }

  private light(): number {
    if (!this.sections.active()) return CALM_LIGHT;
    const scrolled = Math.min(1, window.scrollY / (window.innerHeight * 0.6));
    return 1 - (1 - CALM_LIGHT) * scrolled;
  }
}

function createProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  console.warn('Backdrop shader failed, using the CSS gradient', gl.getProgramInfoLog(program));
  return null;
}
