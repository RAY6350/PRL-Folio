import { Routes } from '@angular/router';
import { CadreAdmin } from './cadre-admin';
import { Connexion } from './connexion';
import { DomainesAdmin } from './domaines-admin';
import { FichiersAdmin } from './fichiers-admin';
import { gardeAdmin } from './garde-admin';
import { MessagesAdmin } from './messages-admin';
import { ParcoursAdmin } from './parcours-admin';
import { EditeurProfil } from './profil-admin';
import { EditeurProjet } from './projet-admin';
import { ProjetsAdmin } from './projets-admin';
import { TableauDeBord } from './tableau-de-bord';

export default [
  { path: 'connexion', component: Connexion, title: 'Connexion — Administration' },
  {
    path: '',
    component: CadreAdmin,
    canActivate: [gardeAdmin],
    children: [
      { path: '', component: TableauDeBord, title: 'Tableau de bord — Administration' },
      { path: 'profil', component: EditeurProfil, title: 'Profil — Administration' },
      { path: 'domaines', component: DomainesAdmin, title: 'Domaines — Administration' },
      { path: 'projets', component: ProjetsAdmin, title: 'Projets — Administration' },
      // :id vaut « nouveau » pour créer un projet.
      { path: 'projets/:id', component: EditeurProjet, title: 'Projet — Administration' },
      { path: 'parcours', component: ParcoursAdmin, title: 'Parcours — Administration' },
      { path: 'messages', component: MessagesAdmin, title: 'Messages — Administration' },
      { path: 'fichiers', component: FichiersAdmin, title: 'Fichiers — Administration' },
    ],
  },
] satisfies Routes;
