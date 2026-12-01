import { Routes } from '@angular/router';

const accueil = () => import('./accueil/accueil').then((m) => m.Accueil);
const pageProjet = () => import('./projet/page-projet').then((m) => m.PageProjet);

export const routes: Routes = [
  { path: '', loadComponent: accueil, title: 'Pepe Raymond Lamah — Administrateur Systèmes et Réseaux' },
  // Le titre d'onglet est posé par chaque composant (nom du projet, ou « Page introuvable »).
  { path: 'projets/:slug', loadComponent: pageProjet },
  // Version anglaise : mêmes pages, langue lue dans l'adresse (LangueCourante).
  { path: 'en', loadComponent: accueil, title: 'Pepe Raymond Lamah — Systems and Network Administrator' },
  { path: 'en/projects/:slug', loadComponent: pageProjet },
  // Administration : chargée à la demande, rendue dans le navigateur seulement (app.routes.server.ts).
  { path: 'admin', loadChildren: () => import('./admin/admin.routes') },
  { path: 'introuvable', loadComponent: () => import('./introuvable/introuvable').then((m) => m.Introuvable) },
  { path: '**', loadComponent: () => import('./introuvable/introuvable').then((m) => m.Introuvable) },
];
