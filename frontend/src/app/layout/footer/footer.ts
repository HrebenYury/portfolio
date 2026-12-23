import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  template: `
    <footer class="container">
      <span>© {{ year }} Yury</span>
      <a routerLink="/">Back to top</a>
    </footer>
  `,
  styles: `
    footer {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 1rem;
      padding-block: 2rem;
      border-top: 1px solid var(--line);
    }
    a {
      color: var(--text);
    }
    span {
      color: var(--muted);
    }
  `,
})
export class Footer {
  protected readonly year = new Date().getFullYear();
}
