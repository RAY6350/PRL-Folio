export interface Profil { nom: string; titre: string; accroche: string; ville: string; email: string; linkedin: string; cv: string; photo: Image; }
export interface Image { src: string; alt: string; largeur: number; hauteur: number; }
export type IdDomaine = 'reseau' | 'systemes' | 'devops-web';
export interface Domaine { id: IdDomaine; titre: string; resume: string; competences: string[]; preuves: string[]; } // preuves = slugs de projets
export interface Projet {
  slug: string; nom: string; type: 'production' | 'lab'; resume: string;
  contexte: string; realisations: string[]; exploitation: string[]; stack: string[];
  lien: string | null; captures: Image[];
  // Schéma de déploiement (projets en production seulement) : étapes de haut en bas, et une note facultative.
  architecture?: { etapes: string[]; note?: string };
}
export interface EtapeParcours { categorie: 'experience' | 'formation' | 'formation-complementaire'; titre: string; organisation: string; lieu: string; periode: string; points: string[]; }
