import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import type { Run, Scene } from './sisyphus';
import type { ObstacleKind } from './sisyphus/obstacles';

type Phase = 'ready' | 'running' | 'paused' | 'over';

const MAX_DENSITY = 2;
const RESTART_DELAY = 0.7;
const FALL_SECONDS = 6;
const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW'];
const DUCK_KEYS = ['ArrowDown', 'KeyS'];
const PAUSE_KEYS = ['Escape', 'KeyP'];

const CAUGHT = 'The second slip was one too many.';
const ENDINGS: Partial<Record<ObstacleKind, string>> = {
  crag: 'Sisyphus ran straight into a rock.',
  bats: 'Sisyphus forgot to duck, and the bats took him.',
};

@Component({
  selector: 'app-game',
  templateUrl: './game.html',
  styleUrl: './game.scss',
  host: {
    '(document:keydown)': 'onKey($event, true)',
    '(document:keyup)': 'onKey($event, false)',
    '(document:visibilitychange)': 'pause()',
    '(window:blur)': 'pause()',
  },
})
export class Game {
  private readonly field = viewChild.required<ElementRef<HTMLElement>>('field');
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly destroyRef = inject(DestroyRef);

  protected readonly phase = signal<Phase>('ready');
  protected readonly result = signal('');
  protected readonly meters = signal(0);

  private loading?: Promise<void>;
  private newRun?: (ahead: number) => Run;
  private scene?: Scene;
  private run?: Run;
  private frame = 0;
  private last = 0;

  constructor() {
    afterNextRender(() => this.watch());
  }

  protected async start(): Promise<void> {
    await this.load();
    if (!this.scene || !this.newRun) return;
    if (this.run?.crash) this.run = this.newRun(this.scene.ahead);
    this.phase.set('running');
    this.canvas().nativeElement.focus({ preventScroll: true });
    this.last = performance.now();
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(this.tick);
  }

  protected pause(): void {
    if (this.phase() !== 'running' || this.run?.crash) return;
    this.run?.duck(false);
    this.phase.set('paused');
  }

  protected jump(): void {
    if (this.phase() === 'running') this.run?.jump();
  }

  protected duck(down: boolean): void {
    if (this.phase() === 'running') this.run?.duck(down);
  }

  protected onKey(event: KeyboardEvent, down: boolean): void {
    const { code } = event;
    if (!down && DUCK_KEYS.includes(code)) this.duck(false);
    const running = this.phase() === 'running';
    const focused = document.activeElement === this.canvas().nativeElement;
    if (event.metaKey || event.ctrlKey || event.altKey || (!running && !focused)) return;

    if (running && DUCK_KEYS.includes(code)) {
      event.preventDefault();
      if (down) this.duck(true);
    } else if (JUMP_KEYS.includes(code)) {
      event.preventDefault();
      if (!down || event.repeat) return;
      if (running && !this.run?.crash) this.jump();
      else if (!this.run?.crash || this.run.sinceCrash > RESTART_DELAY) void this.start();
    } else if (running && down && PAUSE_KEYS.includes(code)) {
      this.pause();
    }
  }

  private readonly tick = (now: number): void => {
    const { run, scene } = this;
    if (!run || !scene || this.phase() === 'paused') return;
    run.update(Math.max(0, Math.min(0.034, (now - this.last) / 1000)));
    this.last = now;
    if (run.crash && run.settled && this.phase() === 'running') {
      this.result.set(`${run.caught ? CAUGHT : ENDINGS[run.crash.kind]} You ran ${run.meters} m.`);
      this.phase.set('over');
    }
    this.meters.set(run.meters);
    scene.draw(run);
    if (run.sinceCrash < FALL_SECONDS) this.frame = requestAnimationFrame(this.tick);
  };

  private watch(): void {
    if (!('IntersectionObserver' in window)) return;
    const field = this.field().nativeElement;
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
        near.disconnect();
        void this.load();
      },
      { rootMargin: '100%' },
    );
    near.observe(field);
    const visible = new IntersectionObserver((entries) => {
      if (!entries[entries.length - 1].isIntersecting) this.pause();
    });
    visible.observe(field);

    this.destroyRef.onDestroy(() => {
      cancelAnimationFrame(this.frame);
      near.disconnect();
      visible.disconnect();
    });
  }

  private load(): Promise<void> {
    this.loading ??= this.setUp().catch((error) => {
      this.loading = undefined;
      throw error;
    });
    return this.loading;
  }

  private async setUp(): Promise<void> {
    const context = this.canvas().nativeElement.getContext('2d');
    if (!context) return;
    const { Run, Scene, Sky } = await import('./sisyphus');
    if (this.destroyRef.destroyed) return;

    const sky = new Sky();
    this.newRun = (ahead) => new Run(ahead);
    const fit = () => {
      const { clientWidth, clientHeight } = this.field().nativeElement;
      if (!clientWidth || !clientHeight) return;
      const density = Math.min(MAX_DENSITY, window.devicePixelRatio || 1);
      const { canvas } = context;
      canvas.width = Math.round(clientWidth * density);
      canvas.height = Math.round(clientHeight * density);

      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.scene = new Scene(context, canvas.width, canvas.height, calm, sky);
      this.run ??= new Run(this.scene.ahead);
      this.run.ahead = this.scene.ahead;
      this.scene.draw(this.run);
    };
    fit();
    const resize = new ResizeObserver(fit);
    resize.observe(this.field().nativeElement);
    this.destroyRef.onDestroy(() => resize.disconnect());
  }
}
