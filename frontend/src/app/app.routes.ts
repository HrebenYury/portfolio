import { Routes } from '@angular/router';
import { Landing } from './landing/landing';
import { NotFound } from './not-found/not-found';

export const routes: Routes = [
  {
    path: '',
    component: Landing,
    children: [
      { path: '', title: 'Yury — Developer', children: [] },
      { path: 'projects', title: 'Projects — Yury', children: [] },
      { path: 'about', title: 'About — Yury', children: [] },
      { path: 'game', title: 'Game — Yury', children: [] },
      { path: 'contact', title: 'Contact — Yury', children: [] },
    ],
  },
  { path: '**', title: 'Page not found', component: NotFound },
];
