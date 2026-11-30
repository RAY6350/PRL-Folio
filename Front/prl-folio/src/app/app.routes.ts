import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./accueil/accueil').then((m) => m.Accueil),
    title: 'Pepe Raymond Lamah — Administrateur Systèmes et Réseaux',
  },
  // Le titre d'onglet est posé par chaque composant (nom du projet, ou « Page introuvable »).
  { path: 'projets/:slug', loadComponent: () => import('./projet/page-projet').then((m) => m.PageProjet) },
  // Administration : chargée à la demande, rendue dans le navigateur seulement (app.routes.server.ts).
  { path: 'admin', loadChildren: () => import('./admin/admin.routes') },
  { path: 'introuvable', loadComponent: () => import('./introuvable/introuvable').then((m) => m.Introuvable) },
  { path: '**', loadComponent: () => import('./introuvable/introuvable').then((m) => m.Introuvable) },
];
