import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./accueil/accueil').then((m) => m.Accueil),
    title: 'Pepe Raymond Lamah — Administrateur Systèmes et Réseaux',
  },
];
