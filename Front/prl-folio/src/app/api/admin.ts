import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Domaine, EtapeParcours, Profil, Projet } from '../data/types';

export interface Moi {
  email: string;
}

export interface TotalParJour {
  date: string;
  total: number;
}

export interface Stats {
  vuesParJour: TotalParJour[];
  vuesParPage: { chemin: string; total: number }[];
  cvParJour: TotalParJour[];
  messagesNonLus: number;
  /** Provenance des visites : « ref:linkedin » (lien de suivi ?ref=), un nom de site, ou « direct ». */
  sources: { valeur: string; total: number }[];
  /** « mobile » ou « ordinateur ». */
  appareils: { valeur: string; total: number }[];
  /** Visiteurs différents chaque jour (un visiteur revenu un autre jour compte à nouveau). */
  visiteursParJour: TotalParJour[];
  /** Visiteurs ayant cliqué : « courriel », « linkedin », « site » (projet en ligne), « pdf » (CV en ligne). */
  actions: { valeur: string; total: number }[];
  /** Dernières visites, la plus récente d'abord : une personne un jour donné. */
  visites: Visite[];
}

export interface Visite {
  debut: string;
  source: string | null;
  appareil: string | null;
  ville: string | null;
  reseau: string | null;
  pages: string[];
  actions: string[];
}

/**
 * Version anglaise (colonne « en » de l'API) : tout est facultatif, un texte vide affiche le français.
 * Listes alignées (competences, extraits, captures) : l'élément i traduit l'élément i du français.
 * « en » absent d'un envoi : traduction inchangée.
 */
export interface ProfilEn { titre: string | null; accroche: string | null; ville: string | null; photoAlt: string | null; }
export interface DomaineEn { titre: string | null; resume: string | null; competences: string[]; }
export interface ProjetEn {
  nom: string | null; resume: string | null; probleme: string | null; contexte: string | null;
  fonctionnalites: string[]; realisations: string[]; exploitation: string[]; architecture: string[];
  architectureNote: string | null; extraits: string[]; captures: string[];
}
export interface EtapeEn { titre: string | null; organisation: string | null; lieu: string | null; periode: string | null; points: string[]; }

export type ProfilAdmin = Omit<Profil, 'cv' | 'cvLangue' | 'photo'> & { photoId: string; en: ProfilEn | null };

export interface DomaineAdmin extends Domaine {
  en: DomaineEn | null;
}

export interface CaptureAdmin {
  fichierId: string;
  alt: string;
  ordre: number;
  src: string;
  largeur: number;
  hauteur: number;
}

/** Corps envoyé (POST/PUT /api/admin/projets) : les captures désignent des fichiers téléversés. */
export interface ProjetSaisi extends Omit<Projet, 'captures' | 'architecture'> {
  architecture: { etapes: string[]; note?: string } | null;
  publie: boolean;
  captures: { fichierId: string; alt: string; ordre: number }[];
  en: ProjetEn | null;
}

export interface ProjetAdmin extends Omit<ProjetSaisi, 'captures'> {
  id: number;
  ordre: number;
  captures: CaptureAdmin[];
}

export interface EtapeSaisie extends EtapeParcours {
  en: EtapeEn | null;
}

export interface EtapeAdmin extends EtapeSaisie {
  id: number;
  ordre: number;
}

export interface Televerse {
  id: string;
  /** null pour un PDF. */
  src: string | null;
  largeur: number | null;
  hauteur: number | null;
}

/** Message reçu par le formulaire de contact. `texte` est brut : l'afficher par interpolation, jamais en innerHTML. */
export interface MessageAdmin {
  id: number;
  nom: string;
  email: string;
  entreprise: string | null;
  texte: string;
  /** ISO 8601, UTC. */
  recuLe: string;
  lu: boolean;
}

/** ProjetAdmin → ProjetSaisi (republier tel quel, en changeant seulement `publie` par exemple). */
export function versSaisie({ id: _id, ordre: _ordre, captures, ...reste }: ProjetAdmin): ProjetSaisi {
  return { ...reste, captures: captures.map(({ fichierId, alt, ordre }) => ({ fichierId, alt, ordre })) };
}

/**
 * API d'administration (contrat : Back/prl-folio-api/API-ADMIN.md).
 * Chaque méthode renvoie une Promise, rejetée avec une HttpErrorResponse en cas d'erreur (lire `status`).
 * Le jeton CSRF (cookie XSRF-TOKEN → en-tête X-XSRF-TOKEN) est ajouté par HttpClient (app.config.ts) ;
 * le cookie est posé par GET /api/admin/moi, que la garde appelle avant toute page protégée.
 */
@Service()
export class AdminApi {
  private readonly http = inject(HttpClient);

  moi(): Promise<Moi> {
    return firstValueFrom(this.http.get<Moi>('/api/admin/moi'));
  }

  connexion(email: string, motDePasse: string, code: string): Promise<unknown> {
    return firstValueFrom(this.http.post('/api/admin/connexion', { email, motDePasse, code }));
  }

  deconnexion(): Promise<unknown> {
    return firstValueFrom(this.http.post('/api/admin/deconnexion', null));
  }

  remettreStatsAZero(): Promise<void> {
    return firstValueFrom(this.http.delete<void>('/api/admin/stats'));
  }

  stats(jours: number): Promise<Stats> {
    return firstValueFrom(this.http.get<Stats>('/api/admin/stats', { params: { jours } }));
  }

  profil(): Promise<ProfilAdmin> {
    return firstValueFrom(this.http.get<ProfilAdmin>('/api/admin/profil'));
  }

  enregistrerProfil(profil: ProfilAdmin): Promise<ProfilAdmin> {
    return firstValueFrom(this.http.put<ProfilAdmin>('/api/admin/profil', profil));
  }

  domaines(): Promise<DomaineAdmin[]> {
    return firstValueFrom(this.http.get<DomaineAdmin[]>('/api/admin/domaines'));
  }

  enregistrerDomaine({ id, titre, resume, competences, preuves, en }: DomaineAdmin): Promise<DomaineAdmin> {
    return firstValueFrom(this.http.put<DomaineAdmin>(`/api/admin/domaines/${id}`, { titre, resume, competences, preuves, en }));
  }

  projets(): Promise<ProjetAdmin[]> {
    return firstValueFrom(this.http.get<ProjetAdmin[]>('/api/admin/projets'));
  }

  creerProjet(projet: ProjetSaisi): Promise<ProjetAdmin> {
    return firstValueFrom(this.http.post<ProjetAdmin>('/api/admin/projets', projet));
  }

  enregistrerProjet(id: number, projet: ProjetSaisi): Promise<ProjetAdmin> {
    return firstValueFrom(this.http.put<ProjetAdmin>(`/api/admin/projets/${id}`, projet));
  }

  supprimerProjet(id: number): Promise<unknown> {
    return firstValueFrom(this.http.delete(`/api/admin/projets/${id}`));
  }

  /** Tous les projets, chacun une fois, dans le nouvel ordre. */
  ordonnerProjets(ids: number[]): Promise<unknown> {
    return firstValueFrom(this.http.put('/api/admin/projets/ordre', ids));
  }

  parcours(): Promise<EtapeAdmin[]> {
    return firstValueFrom(this.http.get<EtapeAdmin[]>('/api/admin/parcours'));
  }

  creerEtape(etape: EtapeSaisie): Promise<EtapeAdmin> {
    return firstValueFrom(this.http.post<EtapeAdmin>('/api/admin/parcours', etape));
  }

  enregistrerEtape(id: number, etape: EtapeSaisie): Promise<EtapeAdmin> {
    return firstValueFrom(this.http.put<EtapeAdmin>(`/api/admin/parcours/${id}`, etape));
  }

  supprimerEtape(id: number): Promise<unknown> {
    return firstValueFrom(this.http.delete(`/api/admin/parcours/${id}`));
  }

  /** multipart/form-data : part `fichier` et champ `usage`. Refus : 400 ou 413 sur `fichier`. */
  televerser(fichier: File, usage: 'image' | 'cv'): Promise<Televerse> {
    const corps = new FormData();
    corps.append('fichier', fichier);
    corps.append('usage', usage);
    return firstValueFrom(this.http.post<Televerse>('/api/admin/fichiers', corps));
  }

  /** Recrée la photo d'origine (celle du CV) comme nouveau fichier ; le profil change à « Enregistrer ». */
  photoOrigine(): Promise<Televerse> {
    return firstValueFrom(this.http.post<Televerse>('/api/admin/fichiers/photo-origine', null));
  }

  /** Vrai si un CV anglais est en ligne (le profil anglais pointe alors vers /api/cv/en). */
  async cvAnglaisPresent(): Promise<boolean> {
    const profil = await firstValueFrom(this.http.get<Profil>('/api/public/profil', { params: { lang: 'en' } }));
    return profil.cvLangue === 'en';
  }

  /** PDF déjà téléversé (`usage=cv`) ; l'ancien CV de cette langue est supprimé s'il ne sert plus. */
  remplacerCv(fichierId: string, langue: 'fr' | 'en' = 'fr'): Promise<unknown> {
    return firstValueFrom(this.http.put('/api/admin/cv', langue === 'en' ? { fichierId, langue } : { fichierId }));
  }

  /** Du plus récent au plus ancien ; `nonLus` : seulement les non lus. */
  messages(nonLus = false): Promise<MessageAdmin[]> {
    return firstValueFrom(this.http.get<MessageAdmin[]>('/api/admin/messages', { params: nonLus ? { nonLus } : {} }));
  }

  marquerLu(id: number, lu: boolean): Promise<unknown> {
    return firstValueFrom(this.http.put(`/api/admin/messages/${id}/lu`, { lu }));
  }

  supprimerMessage(id: number): Promise<unknown> {
    return firstValueFrom(this.http.delete(`/api/admin/messages/${id}`));
  }
}
