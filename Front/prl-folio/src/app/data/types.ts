export interface Profil { nom: string; titre: string; accroche: string; ville: string; email: string; linkedin: string; cv: string;
  /** Langue du CV servi : « fr » sur une page anglaise s'il n'y a pas encore de CV anglais. */
  cvLangue: 'fr' | 'en'; photo: Image; }
export interface Image { src: string; alt: string; largeur: number; hauteur: number; }
export type IdDomaine = 'reseau' | 'systemes' | 'devops-web' | 'supervision';
/** Comment la compétence est pratiquée : en production, en laboratoire, ou en cours d'apprentissage. */
export type StatutCompetence = 'production' | 'lab' | 'apprentissage';
export const LIBELLES_STATUT: Record<StatutCompetence, string> = {
  production: 'En production',
  lab: 'En laboratoire',
  apprentissage: 'En apprentissage',
};
export interface Competence { texte: string; statut: StatutCompetence; }
export interface Domaine { id: IdDomaine; titre: string; resume: string; competences: Competence[]; preuves: string[]; } // preuves = slugs de projets
export type StatutProjet = 'en-ligne' | 'en-developpement' | 'interne';
export interface Extrait { titre: string; code: string; }
export interface Projet {
  slug: string; nom: string; type: 'production' | 'lab'; statut: StatutProjet | null; resume: string;
  probleme: string | null; contexte: string; fonctionnalites: string[];
  realisations: string[]; exploitation: string[]; stack: string[];
  // Extraits de configuration (labs), affichés en blocs de code.
  extraits: Extrait[];
  lien: string | null; captures: Image[];
  // Schéma de déploiement (projets en production seulement) : étapes de haut en bas, et une note facultative.
  architecture?: { etapes: string[]; note?: string };
}
export interface EtapeParcours { categorie: 'experience' | 'formation' | 'formation-complementaire'; titre: string; organisation: string; lieu: string; periode: string; points: string[]; }
