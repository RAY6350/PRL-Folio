import { Component, ElementRef, inject, Injector, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminApi, ProjetAdmin, versSaisie } from '../api/admin';
import { BOUTON, BOUTON_LISTE, deplacer, focaliserApresRendu, TITRE } from './formulaire';

/** Liste des projets : ordre d'affichage, publication, accès à l'édition. */
@Component({
  selector: 'app-projets-admin',
  imports: [RouterLink],
  template: `
    <div class="flex flex-wrap items-center justify-between gap-4">
      <h1 [class]="titre">Projets</h1>
      <a routerLink="/admin/projets/nouveau" [class]="bouton">Nouveau projet</a>
    </div>
    <p aria-live="polite" class="mt-2 font-medium empty:hidden" [class.text-erreur]="enErreur()">{{ annonce() }}</p>

    @if (projets.hasValue()) {
      <ol class="mt-6 space-y-3">
        @for (projet of projets.value(); track projet.id; let i = $index, premier = $first, dernier = $last) {
          <li class="flex flex-wrap items-center justify-between gap-3 rounded border border-trait bg-surface p-3 sm:p-4">
            <span class="min-w-0">
              <a [routerLink]="['/admin/projets', projet.id]" class="font-medium text-accent underline underline-offset-4">{{ projet.nom }}</a>
              <span class="block text-sm text-discret">{{ projet.slug }} · {{ projet.type === 'lab' ? 'Lab' : 'Production' }}</span>
            </span>
            <span class="flex flex-wrap items-center gap-3">
              <label class="flex items-center gap-2">
                <input type="checkbox" class="size-4 accent-accent" [checked]="projet.publie" (change)="publier(projet, $event)" />
                Publié<span class="sr-only"> « {{ projet.nom }} »</span>
              </label>
              <button type="button" [class]="boutonListe" data-action="monter" [attr.aria-disabled]="premier ? 'true' : null"
                [attr.aria-label]="'Monter « ' + projet.nom + ' »'" (click)="bouger(i, -1)">Monter</button>
              <button type="button" [class]="boutonListe" data-action="descendre" [attr.aria-disabled]="dernier ? 'true' : null"
                [attr.aria-label]="'Descendre « ' + projet.nom + ' »'" (click)="bouger(i, 1)">Descendre</button>
            </span>
          </li>
        } @empty {
          <li class="text-discret">Aucun projet.</li>
        }
      </ol>
    } @else if (projets.error()) {
      <p role="alert" class="mt-8 font-medium text-erreur">Les projets n'ont pas pu être chargés. Rechargez la page.</p>
    } @else {
      <p class="mt-8 text-discret">Chargement…</p>
    }
  `,
})
export class ProjetsAdmin {
  private readonly api = inject(AdminApi);
  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly projets = resource({ loader: () => this.api.projets() });
  protected readonly annonce = signal('');
  protected readonly enErreur = signal(false);
  protected readonly titre = TITRE;
  protected readonly bouton = BOUTON;
  protected readonly boutonListe = BOUTON_LISTE;

  private annoncer(texte: string, erreur = false) {
    this.annonce.set(texte);
    this.enErreur.set(erreur);
  }

  protected async publier(projet: ProjetAdmin, evenement: Event) {
    const caseACocher = evenement.target as HTMLInputElement;
    const publie = caseACocher.checked;
    try {
      const enregistre = await this.api.enregistrerProjet(projet.id, { ...versSaisie(projet), publie });
      this.projets.update((liste = []) => liste.map((p) => (p.id === projet.id ? enregistre : p)));
      this.annoncer(publie ? `« ${projet.nom} » est publié.` : `« ${projet.nom} » est retiré du site.`);
    } catch {
      caseACocher.checked = !publie;
      this.annoncer(`La publication de « ${projet.nom} » n'a pas changé. Réessayez.`, true);
    }
  }

  protected async bouger(i: number, sens: -1 | 1) {
    const liste = this.projets.value() ?? [];
    const vers = i + sens;
    if (vers < 0 || vers >= liste.length) return;
    const nouvelle = deplacer(liste, i, vers);
    try {
      await this.api.ordonnerProjets(nouvelle.map((p) => p.id));
    } catch {
      this.annoncer("L'ordre n'a pas changé. Réessayez.", true);
      return;
    }
    this.projets.set(nouvelle);
    this.annoncer(`« ${liste[i].nom} » déplacé en position ${vers + 1} sur ${liste.length}.`);
    const action = sens < 0 ? 'monter' : 'descendre';
    focaliserApresRendu(this.injector, () => this.hote.nativeElement, `li:nth-child(${vers + 1}) [data-action="${action}"]`);
  }
}
