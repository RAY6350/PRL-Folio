import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminApi } from '../api/admin';
import { TITRE } from './formulaire';

const JOURS = 30;
type Langue = 'fr' | 'en';

/** CV publics, français et anglais (remplacement, téléchargements récents). La photo se remplace dans le Profil. */
@Component({
  selector: 'app-fichiers-admin',
  imports: [RouterLink],
  template: `
    <h1 [class]="titre">Fichiers</h1>

    <section aria-labelledby="titre-cv" class="mt-8 space-y-4 rounded border border-trait bg-surface p-4 sm:p-6">
      <h2 id="titre-cv" class="text-xl font-semibold">CV</h2>
      <p><a href="/api/cv" class="text-accent underline underline-offset-4">Voir le CV actuel (compte un téléchargement)</a></p>
      @if (stats.hasValue()) {
        <p>Téléchargements des CV sur {{ jours }} jours : {{ totalCv() }}</p>
      } @else if (stats.error()) {
        <p class="text-discret">Le nombre de téléchargements n'a pas pu être chargé.</p>
      }
      <div>
        <label for="fichier-cv" class="block font-medium">Remplacer le CV (PDF, 5 Mo au plus)</label>
        <input id="fichier-cv" type="file" accept="application/pdf,.pdf" (change)="remplacer($event, 'fr')"
          class="mt-1 block w-full text-sm" [attr.aria-invalid]="statut().fr.erreur ? 'true' : null" aria-describedby="statut-cv" />
        <p id="statut-cv" aria-live="polite" class="mt-1 text-sm font-medium" [class.text-erreur]="statut().fr.erreur">{{ statut().fr.texte }}</p>
      </div>
    </section>

    <section aria-labelledby="titre-cv-en" class="mt-8 space-y-4 rounded border border-trait bg-surface p-4 sm:p-6">
      <h2 id="titre-cv-en" class="text-xl font-semibold">CV anglais</h2>
      @if (cvAnglais.value()) {
        <p><a href="/api/cv/en" class="text-accent underline underline-offset-4">Voir le CV anglais (compte un téléchargement)</a></p>
      } @else if (cvAnglais.hasValue()) {
        <p class="text-discret">Pas encore de CV anglais : les pages /en proposent le CV français, indiqué « (in French) ».</p>
      }
      <div>
        <label for="fichier-cv-en" class="block font-medium">{{ cvAnglais.value() ? 'Remplacer' : 'Ajouter' }} le CV anglais (PDF, 5 Mo au plus)</label>
        <input id="fichier-cv-en" type="file" accept="application/pdf,.pdf" (change)="remplacer($event, 'en')"
          class="mt-1 block w-full text-sm" [attr.aria-invalid]="statut().en.erreur ? 'true' : null" aria-describedby="statut-cv-en" />
        <p id="statut-cv-en" aria-live="polite" class="mt-1 text-sm font-medium" [class.text-erreur]="statut().en.erreur">{{ statut().en.texte }}</p>
      </div>
    </section>

    <section aria-labelledby="titre-photo" class="mt-8 rounded border border-trait bg-surface p-4 sm:p-6">
      <h2 id="titre-photo" class="text-xl font-semibold">Photo</h2>
      <p class="mt-2">La photo de profil se remplace depuis <a routerLink="/admin/profil" class="text-accent underline underline-offset-4">la page Profil</a>.</p>
    </section>
  `,
})
export class FichiersAdmin {
  private readonly api = inject(AdminApi);
  protected readonly jours = JOURS;
  protected readonly stats = resource({ loader: () => this.api.stats(JOURS) });
  protected readonly cvAnglais = resource({ loader: () => this.api.cvAnglaisPresent() });
  protected readonly totalCv = computed(() => (this.stats.value()?.cvParJour ?? []).reduce((n, j) => n + j.total, 0));
  protected readonly statut = signal<Record<Langue, { texte: string; erreur: boolean }>>({
    fr: { texte: '', erreur: false },
    en: { texte: '', erreur: false },
  });
  private readonly envoi = signal(false);
  protected readonly titre = TITRE;

  private annoncer(langue: Langue, texte: string, erreur = false) {
    this.statut.update((s) => ({ ...s, [langue]: { texte, erreur } }));
  }

  /** Contrôle rapide côté navigateur ; l'API vérifie de toute façon les premiers octets du fichier. */
  protected async remplacer(evenement: Event, langue: Langue) {
    const entree = evenement.target as HTMLInputElement;
    const fichier = entree.files?.[0];
    // Le champ reste actif (et garde le focus) pendant l'envoi : un second choix pendant l'envoi est ignoré.
    if (!fichier || this.envoi()) return;
    // Extension seulement : certains systèmes ne donnent aucun type MIME.
    if (!fichier.name.toLowerCase().endsWith('.pdf')) {
      this.annoncer(langue, 'Choisissez un fichier PDF.', true);
      entree.value = '';
      return;
    }
    this.annoncer(langue, 'Envoi…');
    this.envoi.set(true);
    try {
      const { id } = await this.api.televerser(fichier, 'cv');
      await this.api.remplacerCv(id, langue);
      this.annoncer(langue, langue === 'en' ? 'CV anglais enregistré.' : 'CV remplacé.');
      if (langue === 'en') this.cvAnglais.set(true);
    } catch (e) {
      const erreurs = e instanceof HttpErrorResponse ? e.error?.erreurs : null;
      this.annoncer(langue, erreurs?.fichier || erreurs?.fichierId || "Le remplacement n'a pas abouti. Réessayez.", true);
    } finally {
      this.envoi.set(false);
      // Permet de choisir à nouveau le même fichier (sinon aucun événement change).
      entree.value = '';
    }
  }
}
