import { Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import { About } from './about/about';
import { Contact } from './contact/contact';
import { Game } from './game/game';
import { Hero } from './hero/hero';
import { Projects } from './projects/projects';
import { Sections } from './sections';

@Component({
  selector: 'app-landing',
  imports: [Hero, Projects, About, Game, Contact],
  template: `
    <section app-hero id="home" tabindex="-1"></section>
    <section id="projects" tabindex="-1"><app-projects /></section>
    <section id="about" tabindex="-1"><app-about /></section>
    <section id="game" tabindex="-1"><app-game /></section>
    <section id="contact" tabindex="-1"><app-contact /></section>
  `,
})
export class Landing {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly sections = inject(Sections);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (this.sections.current() !== 'home') this.sections.scrollToCurrent(false);
      const stop = this.watch();
      destroyRef.onDestroy(() => {
        stop?.();
        this.sections.active.set(null);
      });
    });
  }

  private watch(): (() => void) | undefined {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const current = entries.find((entry) => entry.isIntersecting)?.target.id;
        if (current) this.sections.active.set(current === 'home' ? '/' : `/${current}`);
      },
      { rootMargin: '-40% 0px -60%' },
    );
    for (const section of this.host.children) observer.observe(section);
    return () => observer.disconnect();
  }
}
