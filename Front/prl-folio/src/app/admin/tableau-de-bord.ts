import { Component, computed, inject, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminApi, TotalParJour } from '../api/admin';

const JOURS = 30;
const JOUR_MS = 86_400_000;
// Conakry est à UTC+0 toute l'année : la date UTC du navigateur est celle des statistiques de l'API.
const FORMAT_JOUR = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

/** Les `n` derniers jours (aujourd'hui compris), du plus ancien au plus récent, au format AAAA-MM-JJ. */
function derniersJours(n: number): string[] {
  const maintenant = Date.now();
  return Array.from({ length: n }, (_, i) => new Date(maintenant - (n - 1 - i) * JOUR_MS).toISOString().slice(0, 10));
}

/** L'API omet les jours à 0 : on les complète pour dessiner une barre par jour. */
function parJour(points: TotalParJour[]): Map<string, number> {
  return new Map(points.map((p) => [p.date, p.total]));
}

const somme = (valeurs: number[]) => valeurs.reduce((a, b) => a + b, 0);

@Component({
  selector: 'app-tableau-de-bord',
  imports: [RouterLink],
  template: `
    <h1 class="text-[1.953rem] font-semibold leading-tight tracking-tight">Tableau de bord</h1>

    @if (stats.hasValue()) {
      <dl class="mt-8 grid gap-4 sm:grid-cols-3">
        <div class="rounded border border-trait bg-surface p-4">
          <dt class="text-sm text-discret">Vues sur {{ jours }} jours</dt>
          <dd class="mt-1 text-3xl font-semibold">{{ totalVues() }}</dd>
        </div>
        <div class="rounded border border-trait bg-surface p-4">
          <dt class="text-sm text-discret">Téléchargements du CV sur {{ jours }} jours</dt>
          <dd class="mt-1 text-3xl font-semibold">{{ totalCv() }}</dd>
        </div>
        <div class="rounded border border-trait bg-surface p-4">
          <dt class="text-sm text-discret">Messages non lus</dt>
          <dd class="mt-1">
            <span class="text-3xl font-semibold">{{ stats.value().messagesNonLus }}</span>
            <a routerLink="/admin/messages" class="ml-3 text-sm text-accent underline underline-offset-4">Lire les messages</a>
          </dd>
        </div>
      </dl>

      <section class="mt-10" aria-labelledby="titre-vues">
        <h2 id="titre-vues" class="text-xl font-semibold">Vues par jour</h2>
        <svg role="img" aria-labelledby="graphe-titre graphe-desc" [attr.viewBox]="'0 0 ' + lignes().length * 10 + ' 100'"
          preserveAspectRatio="none" class="mt-4 block h-40 w-full rounded border border-trait bg-surface">
          <title id="graphe-titre">Vues par jour sur les {{ jours }} derniers jours</title>
          <desc id="graphe-desc">{{ description() }}</desc>
          @for (ligne of lignes(); track ligne.date; let i = $index) {
            <rect [attr.x]="i * 10 + 1.5" [attr.y]="100 - hauteur(ligne.vues)" width="7" [attr.height]="hauteur(ligne.vues)" class="fill-accent" />
          }
        </svg>
        <p class="mt-1 flex justify-between text-sm text-discret" aria-hidden="true">
          <span>{{ lignes()[0].libelle }}</span><span>{{ lignes()[lignes().length - 1].libelle }}</span>
        </p>

        <details class="mt-4">
          <summary class="cursor-pointer text-accent underline underline-offset-4">Voir les données</summary>
          <table class="mt-3 w-full text-left text-sm">
            <caption class="sr-only">Vues et téléchargements du CV par jour</caption>
            <thead>
              <tr class="border-b border-trait"><th scope="col" class="py-1">Jour</th><th scope="col">Vues</th><th scope="col">Téléchargements du CV</th></tr>
            </thead>
            <tbody>
              @for (ligne of lignes(); track ligne.date) {
                <tr class="border-b border-trait"><th scope="row" class="py-1 font-normal">{{ ligne.libelle }}</th><td>{{ ligne.vues }}</td><td>{{ ligne.cv }}</td></tr>
              }
            </tbody>
          </table>
        </details>
      </section>

      <section class="mt-10" aria-labelledby="titre-pages">
        <h2 id="titre-pages" class="text-xl font-semibold">Vues par page</h2>
        @if (stats.value().vuesParPage.length) {
          <table class="mt-4 w-full text-left text-sm">
            <caption class="sr-only">Vues par page sur {{ jours }} jours, de la plus vue à la moins vue</caption>
            <thead>
              <tr class="border-b border-trait"><th scope="col" class="py-1">Page</th><th scope="col">Vues</th></tr>
            </thead>
            <tbody>
              @for (page of stats.value().vuesParPage; track page.chemin) {
                <tr class="border-b border-trait"><th scope="row" class="py-1 font-normal">{{ page.chemin }}</th><td>{{ page.total }}</td></tr>
              }
            </tbody>
          </table>
        } @else {
          <p class="mt-4 text-discret">Aucune vue sur la période.</p>
        }
      </section>
    } @else if (stats.error()) {
      <p role="alert" class="mt-8 font-medium text-erreur">Les statistiques n'ont pas pu être chargées. Rechargez la page.</p>
    } @else {
      <p class="mt-8 text-discret">Chargement des statistiques…</p>
    }
  `,
})
export class TableauDeBord {
  private readonly api = inject(AdminApi);
  protected readonly jours = JOURS;
  protected readonly stats = resource({ loader: () => this.api.stats(JOURS) });

  protected readonly lignes = computed(() => {
    if (!this.stats.hasValue()) return [];
    const vues = parJour(this.stats.value().vuesParJour);
    const cv = parJour(this.stats.value().cvParJour);
    return derniersJours(JOURS).map((date) => ({
      date,
      libelle: FORMAT_JOUR.format(new Date(date)),
      vues: vues.get(date) ?? 0,
      cv: cv.get(date) ?? 0,
    }));
  });
  protected readonly totalVues = computed(() => somme(this.lignes().map((l) => l.vues)));
  protected readonly totalCv = computed(() => somme(this.lignes().map((l) => l.cv)));
  private readonly maximum = computed(() => Math.max(1, ...this.lignes().map((l) => l.vues)));
  protected readonly description = computed(() => {
    const pic = this.lignes().find((l) => l.vues === this.maximum());
    return `${this.totalVues()} vues au total` + (pic ? `, au plus ${pic.vues} le ${pic.libelle}.` : '.');
  });

  protected hauteur(vues: number): number {
    return (vues / this.maximum()) * 96;
  }
}
