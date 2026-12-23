import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Sections } from '../../landing/sections';
import { LINKS } from '../links';

@Component({
  selector: 'app-header',
  imports: [RouterLink],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {
  protected readonly sections = inject(Sections);
  protected readonly links = LINKS;
}
