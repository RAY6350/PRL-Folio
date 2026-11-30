import { Component, input } from '@angular/core';
import { Routes } from '@angular/router';
import { CadreAdmin } from './cadre-admin';
import { Connexion } from './connexion';
import { gardeAdmin } from './garde-admin';
import { TableauDeBord } from './tableau-de-bord';

/** Emplacement des pages des Tasks 11–12 : la navigation fonctionne déjà. `titre` vient des `data` de la route. */
@Component({
  selector: 'app-a-venir',
  template: `
    <h1 class="text-[1.953rem] font-semibold leading-tight tracking-tight">{{ titre() }}</h1>
    <p class="mt-4 text-discret">À venir.</p>
  `,
})
class AVenir {
  readonly titre = input.required<string>();
}

const aVenir = (path: string, titre: string) => ({ path, component: AVenir, title: `${titre} — Administration`, data: { titre } });

export default [
  { path: 'connexion', component: Connexion, title: 'Connexion — Administration' },
  {
    path: '',
    component: CadreAdmin,
    canActivate: [gardeAdmin],
    children: [
      { path: '', component: TableauDeBord, title: 'Tableau de bord — Administration' },
      aVenir('profil', 'Profil'),
      aVenir('domaines', 'Domaines'),
      aVenir('projets', 'Projets'),
      aVenir('projets/:id', 'Projet'),
      aVenir('parcours', 'Parcours'),
      aVenir('messages', 'Messages'),
      aVenir('fichiers', 'Fichiers'),
    ],
  },
] satisfies Routes;
