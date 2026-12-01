// Tests seulement : réponses de l'API publique (même forme que le JSON servi) et aide pour les servir.
import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Domaine, EtapeParcours, Profil, Projet } from '../data/types';
import { ProjetAdmin } from './admin';

export const ID_PHOTO = '0f6b2c1e-4d3a-4f7b-9a51-2c8e6d1b7a40';
export const ID_CAPTURE_AGA = '7c1d9e2a-5b8f-4a63-8e0d-91f4b2c6a3d5';

export const PROFIL: Profil = {
  nom: 'Pepe Raymond Lamah',
  titre: 'Administrateur Systèmes et Réseaux — orientation DevOps',
  accroche: 'Administrateur Systèmes et Réseaux, spécialisé dans l\'exploitation d\'infrastructures télécoms.',
  ville: 'Conakry, Guinée',
  email: 'raymondlamah@gmail.com',
  linkedin: 'https://www.linkedin.com/in/raymond-lamah',
  cv: '/api/cv',
  cvLangue: 'fr',
  photo: { src: `/api/fichiers/${ID_PHOTO}`, alt: 'Portrait de Pepe Raymond Lamah', largeur: 480, hauteur: 480 },
};

const AGA: Projet = {
  slug: 'aga',
  nom: 'AGA',
  type: 'production',
  statut: 'en-ligne',
  probleme: 'Une auto-école doit suivre au même endroit ses candidats, ses véhicules et sa caisse.',
  fonctionnalites: ['Espace candidat en ligne.', 'Caisse : paiements, dépenses et clôture de caisse.'],
  extraits: [],
  resume: 'Plateforme de gestion d\'auto-école en production, que je déploie et exploite sur mon VPS.',
  contexte: 'AGA est une plateforme d\'auto-école en ligne sur aga-plus.com.',
  realisations: ['Application web : front Angular, API Spring Boot, base PostgreSQL 16.'],
  exploitation: ['J\'ai isolé l\'application dans sa propre pile Docker Compose (agaplus-prod).'],
  stack: ['Angular', 'Spring Boot', 'PostgreSQL 16'],
  architecture: {
    etapes: ['Visiteur (HTTPS)', 'nginx (TLS, reverse proxy)', 'pile Docker agaplus-prod : web → API → PostgreSQL'],
    note: 'sauvegarde nocturne + copie chiffrée hors serveur (rclone)',
  },
  lien: 'https://aga-plus.com',
  captures: [{ src: `/api/fichiers/${ID_CAPTURE_AGA}`, alt: 'Page d\'accueil d\'AGA', largeur: 1440, hauteur: 900 }],
};

const ANSG: Projet = {
  slug: 'ansg',
  nom: 'MyANSG',
  type: 'production',
  statut: 'en-ligne',
  probleme: null,
  fonctionnalites: [],
  extraits: [],
  resume: 'Plateforme de l\'Association Nationale des Scouts de Guinée, conteneurisée et testée à chaque push.',
  contexte: 'MyANSG est la plateforme en ligne de l\'Association Nationale des Scouts de Guinée.',
  realisations: ['Application web : front Angular, API Spring Boot, base PostgreSQL 17.'],
  exploitation: ['Pile Docker Compose : PostgreSQL, backend et frontend.'],
  stack: ['Angular', 'Spring Boot', 'PostgreSQL 17'],
  lien: 'https://ansg-conakry.com',
  captures: [],
};

const GESTION_RH: Projet = {
  slug: 'gestion-rh',
  nom: 'Gestion RH',
  type: 'production',
  statut: 'interne',
  probleme: null,
  fonctionnalites: ['Présences et congés.'],
  extraits: [],
  resume: 'SIRH interne : personnel, contrats, présence, paie et bulletins.',
  contexte: 'Gestion RH est un SIRH interne. Il n\'est pas publié en ligne.',
  realisations: ['Gestion du personnel et des contrats (CDI, CDD).'],
  exploitation: [],
  stack: ['Angular 22', 'Spring Boot', 'Python'],
  lien: null,
  captures: [],
};

const LAB_AD: Projet = {
  slug: 'lab-active-directory',
  nom: 'Lab Active Directory',
  type: 'lab',
  statut: null,
  probleme: null,
  fonctionnalites: [],
  extraits: [{ titre: "Création d'une unité d'organisation", code: 'New-ADOrganizationalUnit -Name "Utilisateurs"' }],
  resume: 'Domaine Active Directory complet sous VMware.',
  contexte: 'Lab personnel pour pratiquer l\'administration d\'un domaine Windows.',
  realisations: ['Domaine Active Directory complet sur Windows Server 2022.'],
  exploitation: [],
  stack: ['Windows Server 2022', 'Active Directory'],
  lien: null,
  captures: [],
};

/** AGA servi avec ?lang=en. */
export const AGA_EN: Projet = {
  ...AGA,
  resume: 'Driving school management platform in production, which I deploy and operate on my VPS.',
  probleme: 'A driving school needs to track its students, its vehicles and its cash desk in one place.',
  contexte: 'AGA is an online driving school platform at aga-plus.com.',
};

// Ordre de l'API mélangé exprès : l'accueil range lui-même production puis labs.
export const PROJETS: Projet[] = [AGA, LAB_AD, ANSG, GESTION_RH];

export const DOMAINES: Domaine[] = [
  { id: 'reseau', titre: 'Réseau & Télécom', resume: 'Réseau d\'un FAI.', competences: [{ texte: 'MikroTik RouterOS v7', statut: 'production' }], preuves: [] },
  { id: 'systemes', titre: 'Systèmes', resume: 'Windows Server et Ubuntu.', competences: [{ texte: 'Ubuntu Server', statut: 'production' }, { texte: 'VMware', statut: 'lab' }], preuves: ['aga', 'lab-active-directory'] },
  { id: 'devops-web', titre: 'DevOps & Web', resume: 'Applications conteneurisées.', competences: [{ texte: 'Docker', statut: 'production' }], preuves: ['aga', 'inconnu'] },
  { id: 'supervision', titre: 'Supervision & Observabilité', resume: "Supervision du réseau d'un FAI.", competences: [{ texte: 'Zabbix', statut: 'production' }], preuves: ['lab-supervision-linux'] },
];

export const PARCOURS: EtapeParcours[] = [
  { categorie: 'experience', titre: 'Administrateur Réseau', organisation: 'Leadernet Service', lieu: 'Conakry, Guinée', periode: 'Depuis juil. 2025', points: ['Exploitation du réseau d\'un FAI.'] },
  { categorie: 'formation', titre: 'Mastère Systèmes de Télécommunications et Réseaux', organisation: 'Université', lieu: 'Conakry, Guinée', periode: '2023 – 2025', points: [] },
  { categorie: 'formation-complementaire', titre: 'Windows Server 2022', organisation: 'Formation en ligne', lieu: 'En ligne', periode: '2024', points: [] },
];

/** Réponse d'erreur de l'API (statut HTTP). */
export class ErreurApi {
  constructor(readonly status: number) {}
}

export const API: Record<string, object> = {
  '/api/public/profil': PROFIL,
  '/api/public/domaines': DOMAINES,
  '/api/public/projets': PROJETS,
  '/api/public/parcours': PARCOURS,
  ...Object.fromEntries(PROJETS.map((p) => [`/api/public/projets/${p.slug}`, p])),
};

/** Lance le rendu, répond aux appels en attente (URL absente de `reponses` : 404), puis attend la stabilité. */
export async function servir(fixture: ComponentFixture<unknown>, reponses: Record<string, object> = API): Promise<HTMLElement> {
  const http = TestBed.inject(HttpTestingController);
  fixture.detectChanges();
  for (const requete of http.match(() => true)) {
    const corps = requete.request.url in reponses ? reponses[requete.request.url] : new ErreurApi(404);
    if (corps instanceof ErreurApi) requete.flush(null, { status: corps.status, statusText: 'Erreur' });
    else requete.flush(corps);
  }
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

// Administration : GET /api/admin/projets.
export const PROJETS_ADMIN: ProjetAdmin[] = [
  {
    id: 1, ordre: 1, publie: true, slug: 'aga', nom: 'AGA', type: 'production', statut: 'en-ligne', resume: 'Plateforme.', probleme: null, contexte: 'Auto-école.', fonctionnalites: [], extraits: [],
    realisations: ['Front Angular', 'API Spring Boot'], exploitation: ['Docker Compose'], stack: ['Angular', 'Docker'],
    lien: 'https://aga-plus.com', architecture: { etapes: ['Visiteur', 'nginx'], note: 'Un seul VPS.' },
    captures: [{ fichierId: 'cap-1', alt: 'Accueil AGA', ordre: 0, src: '/api/fichiers/cap-1', largeur: 1440, hauteur: 900 }],
    en: null,
  },
  {
    id: 2, ordre: 2, publie: true, slug: 'lab-reseau', nom: 'Lab réseau', type: 'lab', statut: null, resume: 'Lab.', probleme: null, contexte: 'GNS3.', fonctionnalites: [], extraits: [],
    realisations: [], exploitation: [], stack: [], lien: null, architecture: null, captures: [], en: null,
  },
];
