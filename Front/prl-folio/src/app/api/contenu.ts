import { httpResource } from '@angular/common/http';
import { InjectionToken } from '@angular/core';
import { Domaine, EtapeParcours, Profil, Projet } from '../data/types';

// Contenu public servi par l'API. Côté serveur, l'intercepteur envoie ces appels à l'API interne ;
// dans le navigateur, le cache de transfert rend la réponse du serveur sans nouvel appel.
export const profilResource = () => httpResource<Profil>(() => '/api/public/profil');
export const domainesResource = () => httpResource<Domaine[]>(() => '/api/public/domaines');
export const projetsResource = () => httpResource<Projet[]>(() => '/api/public/projets');
export const projetResource = (slug: () => string) =>
  httpResource<Projet>(() => `/api/public/projets/${encodeURIComponent(slug())}`);
export const parcoursResource = () => httpResource<EtapeParcours[]>(() => '/api/public/parcours');

/** Profil partagé (en-tête, pied, accueil) : un seul appel par rendu au lieu d'un par composant. */
export const PROFIL = new InjectionToken('PROFIL', { providedIn: 'root', factory: profilResource });
