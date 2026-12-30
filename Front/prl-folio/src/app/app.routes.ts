import { Routes } from '@angular/router';

const accueil = () => import('./accueil/accueil').then((m) => m.Accueil);
const pageProjet = () => import('./projet/page-projet').then((m) => m.PageProjet);
const pageCv = () => import('./cv/page-cv').then((m) => m.PageCv);

export const routes: Routes = [
  { path: '', loadComponent: accueil, title: 'Pepe Raymond Lamah — Ingénieur Infrastructure & Systèmes' },
  // Le titre d'onglet est posé par chaque composant (nom du projet, ou « Page introuvable »).
  { path: 'projets/:slug', loadComponent: pageProjet },
  // CV en ligne, généré à partir du contenu du site (imprimable / enregistrable en PDF).
  { path: 'cv', loadComponent: pageCv, title: 'Pepe Raymond Lamah — CV Réseaux', data: { orientation: 'reseau' } },
  { path: 'cv/devops', loadComponent: pageCv, title: 'Pepe Raymond Lamah — CV DevOps', data: { orientation: 'devops' } },
  // Version anglaise : mêmes pages, langue lue dans l'adresse (LangueCourante).
  { path: 'en', loadComponent: accueil, title: 'Pepe Raymond Lamah — IT Infrastructure & Systems Engineer' },
  { path: 'en/projects/:slug', loadComponent: pageProjet },
  { path: 'en/cv', loadComponent: pageCv, title: 'Pepe Raymond Lamah — Networking résumé', data: { orientation: 'reseau' } },
  { path: 'en/cv/devops', loadComponent: pageCv, title: 'Pepe Raymond Lamah — DevOps résumé', data: { orientation: 'devops' } },
  // Administration : chargée à la demande, rendue dans le navigateur seulement (app.routes.server.ts).
  { path: 'admin', loadChildren: () => import('./admin/admin.routes') },
  { path: 'introuvable', loadComponent: () => import('./introuvable/introuvable').then((m) => m.Introuvable) },
  { path: '**', loadComponent: () => import('./introuvable/introuvable').then((m) => m.Introuvable) },
];
