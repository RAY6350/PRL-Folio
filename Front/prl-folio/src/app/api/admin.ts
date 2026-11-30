import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';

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

  connexion(email: string, motDePasse: string): Promise<unknown> {
    return firstValueFrom(this.http.post('/api/admin/connexion', { email, motDePasse }));
  }

  deconnexion(): Promise<unknown> {
    return firstValueFrom(this.http.post('/api/admin/deconnexion', null));
  }

  stats(jours: number): Promise<Stats> {
    return firstValueFrom(this.http.get<Stats>('/api/admin/stats', { params: { jours } }));
  }
}
