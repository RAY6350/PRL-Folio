import { httpResource } from '@angular/common/http';
import { inject, InjectionToken } from '@angular/core';
import { Domaine, EtapeParcours, Profil, Projet } from '../data/types';
import { LangueCourante } from '../i18n/langue';

// Contenu public servi par l'API. Côté serveur, l'intercepteur envoie ces appels à l'API interne ;
// dans le navigateur, le cache de transfert rend la réponse du serveur sans nouvel appel.
// Pages /en : « ?lang=en » (l'API retombe sur le français pour ce qui n'est pas traduit).
function enLangue(chemin: () => string) {
  const langue = inject(LangueCourante).actuelle;
  return () => chemin() + (langue() === 'en' ? '?lang=en' : '');
}

export const profilResource = () => httpResource<Profil>(enLangue(() => '/api/public/profil'));
export const domainesResource = () => httpResource<Domaine[]>(enLangue(() => '/api/public/domaines'));
export const projetsResource = () => httpResource<Projet[]>(enLangue(() => '/api/public/projets'));
export const projetResource = (slug: () => string) =>
  httpResource<Projet>(enLangue(() => `/api/public/projets/${encodeURIComponent(slug())}`));
export const parcoursResource = () => httpResource<EtapeParcours[]>(enLangue(() => '/api/public/parcours'));

/** Profil partagé (en-tête, pied, accueil) : un seul appel par rendu au lieu d'un par composant. */
export const PROFIL = new InjectionToken('PROFIL', { providedIn: 'root', factory: profilResource });
