import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Backdrop } from './layout/backdrop/backdrop';
import { Footer } from './layout/footer/footer';
import { Header } from './layout/header/header';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Backdrop, Header, Footer],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {}
