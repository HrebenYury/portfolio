import { DOCUMENT, Injectable, inject, signal } from '@angular/core';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class Sections {
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);

  readonly active = signal<string | null>(null);

  constructor() {
    let back = false;
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) back = event.navigationTrigger === 'popstate';
      if (event instanceof NavigationEnd && event.id > 1 && !back) this.scrollToCurrent(true);
    });
  }

  current(): string {
    return this.router.url.split(/[?#]/)[0].slice(1) || 'home';
  }

  scrollToCurrent(smooth: boolean): void {
    const section = this.document.getElementById(this.current());
    if (!section) return;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    section.scrollIntoView({ behavior: smooth && !calm ? 'smooth' : 'instant' });
    if (smooth) section.focus({ preventScroll: true });
  }
}
