import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from './app';
import { appConfig } from './app.config';

describe('App', () => {
  const scrolled: string[] = [];

  beforeEach(() => {
    scrolled.length = 0;
    window.scrollTo = () => undefined;
    Element.prototype.scrollIntoView = function () {
      scrolled.push(this.id);
    };
    TestBed.configureTestingModule({ imports: [App], providers: appConfig.providers });
  });

  async function open(url: string) {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    await TestBed.inject(Router).navigateByUrl(url);
    await fixture.whenStable();
    return { fixture, page: fixture.nativeElement as HTMLElement };
  }

  it('shows every section on one page and scrolls to it from the menu', async () => {
    const { fixture, page } = await open('/');
    const ids = [...page.querySelectorAll('app-landing > section')].map((section) => section.id);
    expect(ids).toEqual(['home', 'projects', 'about', 'game', 'contact']);
    expect(scrolled).toEqual([]);

    const about = page.querySelector<HTMLElement>('app-header a[href="/about"]')!;
    about.click();
    await fixture.whenStable();
    about.click();
    await fixture.whenStable();
    expect(scrolled).toEqual(['about', 'about']);
  });

  it('opens the requested section from a direct link', async () => {
    await open('/contact');
    expect(scrolled).toEqual(['contact']);
  });

  it('shows the 404 page for an unknown address', async () => {
    const { page } = await open('/no-such-page');
    expect(page.querySelector('app-landing')).toBeNull();
    expect(page.querySelector('h1')?.textContent).toContain('Page not found');
  });
});
