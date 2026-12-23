import { Component, computed, inject, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminApi, TotalParJour } from '../api/admin';
import { DELAI_LECTURE_MS, exclureMoi, moiExclu } from '../api/mesure-vues';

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

const FORMAT_HEURE = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });

const PAGES: Record<string, string> = {
  '/': 'Accueil', '/en': 'Accueil (EN)', '/cv': 'CV Réseaux', '/cv/devops': 'CV DevOps', '/en/cv': 'CV Réseaux (EN)', '/en/cv/devops': 'CV DevOps (EN)',
};

const GESTES: Record<string, string> = {
  cv: 'a téléchargé ton CV', courriel: 'a cliqué sur ton e-mail', linkedin: 'est allé sur ton LinkedIn',
  site: 'a ouvert un projet en ligne', pdf: 'a enregistré ton CV en ligne',
};

const ACTIONS = [
  { valeur: 'cv', libelle: 'Clic sur « Télécharger le CV »' },
  { valeur: 'courriel', libelle: 'Clic sur ton adresse e-mail' },
  { valeur: 'linkedin', libelle: 'Clic vers ton LinkedIn' },
  { valeur: 'site', libelle: "Ouverture d'un de tes projets en ligne" },
  { valeur: 'pdf', libelle: '« Enregistrer en PDF » sur le CV en ligne' },
];

@Component({
  selector: 'app-tableau-de-bord',
  imports: [RouterLink],
  template: `
    <h1 class="text-[1.953rem] font-semibold leading-tight tracking-tight">Tableau de bord</h1>

    @if (stats.hasValue()) {
      <dl class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div class="rounded border border-trait bg-surface p-4">
          <dt class="text-sm text-discret">Vues sur {{ jours }} jours</dt>
          <dd class="mt-1 text-3xl font-semibold">{{ totalVues() }}</dd>
        </div>
        <div class="rounded border border-trait bg-surface p-4">
          <dt class="text-sm text-discret">Visiteurs différents sur {{ jours }} jours</dt>
          <dd class="mt-1 text-3xl font-semibold">{{ totalVisiteurs() }}</dd>
          <dd class="mt-1 text-xs text-discret">Un visiteur compte une fois par jour.</dd>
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

      <section class="mt-10" aria-labelledby="titre-lien">
        <h2 id="titre-lien" class="text-xl font-semibold">Un lien par recruteur</h2>
        <p class="mt-2 max-w-prose text-sm text-discret">
          Écris son nom, copie le lien et envoie-le-lui. Quand il l'ouvre, ce nom s'affiche dans la colonne « D'où ».
        </p>
        <label class="mt-4 block text-sm font-medium" for="nom-lien">Nom du recruteur ou de l'entreprise</label>
        <input id="nom-lien" class="champ max-w-sm" placeholder="Orange" [value]="nomLien()" (input)="saisirNom($event)" />
        @if (lien()) {
          <p class="mt-3 flex flex-wrap items-center gap-3">
            <code class="break-all font-mono text-sm">{{ lien() }}</code>
            <button type="button" class="bouton bouton-secondaire px-3 py-1.5 text-sm" (click)="copier()">{{ copie() ? 'Copié' : 'Copier' }}</button>
          </p>
        }
      </section>

      <section class="mt-10" aria-labelledby="titre-visites">
        <h2 id="titre-visites" class="text-xl font-semibold">Dernières visites</h2>
        @if (visites().length) {
          <div class="mt-4 overflow-x-auto" role="region" aria-label="Tableau des visites récentes" tabindex="0">
            <table class="w-full min-w-[60rem] text-left text-sm">
              <caption class="sr-only">Les dernières visites, la plus récente d'abord</caption>
              <thead>
                <tr class="border-b border-trait">
                  <th scope="col" class="py-1 pr-4">Quand</th><th scope="col" class="pr-4">D'où</th><th scope="col" class="pr-4">Ville</th>
                  <th scope="col" class="pr-4">Réseau</th><th scope="col" class="pr-4">Appareil</th>
                  <th scope="col" class="pr-4">Pages lues</th><th scope="col">Ce que la personne a fait</th>
                </tr>
              </thead>
              <tbody>
                @for (visite of visites(); track $index) {
                  <tr class="border-b border-trait align-top">
                    <th scope="row" class="whitespace-nowrap py-1.5 pr-4 font-normal">{{ visite.quand }}</th>
                    <td class="pr-4 font-medium">{{ visite.source }}</td>
                    <td class="pr-4">{{ visite.ville }}</td>
                    <td class="pr-4">{{ visite.reseau }}</td>
                    <td class="pr-4">{{ visite.appareil }}</td>
                    <td class="pr-4">{{ visite.pages }}</td>
                    <td>{{ visite.gestes }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <p class="mt-2 text-xs text-discret">
            Ville et réseau approximatifs, d'après l'adresse Internet (non conservée).
            <a href="https://db-ip.com" target="_blank" rel="noopener" class="underline">IP Geolocation by DB-IP</a>
          </p>
        } @else {
          <p class="mt-4 text-discret">Personne pour l'instant. Une visite apparaît ici après 5 secondes de lecture.</p>
        }
      </section>

      <section class="mt-10" aria-labelledby="titre-interet">
        <h2 id="titre-interet" class="text-xl font-semibold">Signes d'intérêt</h2>
        <p class="mt-2 max-w-prose text-sm text-discret">Nombre de personnes qui ont fait ce geste (une fois par jour et par personne).</p>
        <table class="mt-4 w-full text-left text-sm">
          <caption class="sr-only">Signes d'intérêt sur {{ jours }} jours</caption>
          <thead>
            <tr class="border-b border-trait"><th scope="col" class="py-1">Geste</th><th scope="col">Personnes</th></tr>
          </thead>
          <tbody>
            @for (action of interets(); track action.libelle) {
              <tr class="border-b border-trait"><th scope="row" class="py-1 font-normal">{{ action.libelle }}</th><td>{{ action.total }}</td></tr>
            }
          </tbody>
        </table>
      </section>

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

      <section class="mt-10" aria-labelledby="titre-provenance">
        <h2 id="titre-provenance" class="text-xl font-semibold">D'où viennent les visites</h2>
        <p class="mt-2 max-w-prose text-sm text-discret">
          Une visite sans lien de suivi est rattachée au site d'où elle vient, ou à « direct ».
        </p>
        @if (stats.value().sources.length) {
          <table class="mt-4 w-full text-left text-sm">
            <caption class="sr-only">Visites par provenance sur {{ jours }} jours, de la plus fréquente à la moins fréquente</caption>
            <thead>
              <tr class="border-b border-trait"><th scope="col" class="py-1">Provenance</th><th scope="col">Visites</th></tr>
            </thead>
            <tbody>
              @for (source of stats.value().sources; track source.valeur) {
                <tr class="border-b border-trait"><th scope="row" class="py-1 font-normal">{{ libelleSource(source.valeur) }}</th><td>{{ source.total }}</td></tr>
              }
            </tbody>
          </table>
        } @else {
          <p class="mt-4 text-discret">Aucune visite mesurée sur la période.</p>
        }
      </section>

      <section class="mt-10" aria-labelledby="titre-appareils">
        <h2 id="titre-appareils" class="text-xl font-semibold">Appareils</h2>
        @if (stats.value().appareils.length) {
          <table class="mt-4 w-full text-left text-sm">
            <caption class="sr-only">Visites par type d'appareil sur {{ jours }} jours</caption>
            <thead>
              <tr class="border-b border-trait"><th scope="col" class="py-1">Appareil</th><th scope="col">Visites</th></tr>
            </thead>
            <tbody>
              @for (appareil of stats.value().appareils; track appareil.valeur) {
                <tr class="border-b border-trait"><th scope="row" class="py-1 font-normal">{{ appareil.valeur === 'mobile' ? 'Mobile' : 'Ordinateur' }}</th><td>{{ appareil.total }}</td></tr>
              }
            </tbody>
          </table>
        } @else {
          <p class="mt-4 text-discret">Aucune visite mesurée sur la période.</p>
        }
      </section>

      <section class="mt-10" aria-labelledby="titre-reglages">
        <h2 id="titre-reglages" class="text-xl font-semibold">Réglages de la mesure</h2>
        <p class="mt-2 max-w-prose text-sm text-discret">
          Une page compte après {{ delai }} secondes à l'écran, une seule fois par personne et par jour. Les robots ne comptent pas.
        </p>
        <label class="mt-4 flex items-start gap-3">
          <input type="checkbox" class="mt-1 size-4" [checked]="exclu()" (change)="basculer($event)" />
          <span>Ne pas compter mes visites depuis ce navigateur
            <span class="block text-sm text-discret">À faire aussi sur ton téléphone : connecte-toi une fois à l'administration avec.</span>
          </span>
        </label>
        <button type="button" class="bouton bouton-secondaire mt-4" (click)="remettreAZero()">Remettre les compteurs à zéro</button>
        @if (erreur()) {
          <p role="alert" class="mt-2 font-medium text-erreur">La remise à zéro a échoué. Recharge la page puis réessaie.</p>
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
  protected readonly delai = DELAI_LECTURE_MS / 1000;
  protected readonly exclu = signal(moiExclu());
  protected readonly erreur = signal(false);

  protected readonly interets = computed(() => {
    const comptes = this.stats.hasValue() ? this.stats.value().actions : [];
    return ACTIONS.map((a) => ({ libelle: a.libelle, total: comptes.find((c) => c.valeur === a.valeur)?.total ?? 0 }));
  });

  protected readonly visites = computed(() =>
    (this.stats.hasValue() ? this.stats.value().visites : []).map((v) => ({
      quand: FORMAT_HEURE.format(new Date(v.debut)),
      source: !v.source ? '—' : v.source === 'direct' ? 'Direct' : v.source.replace(/^ref:/, ''),
      ville: v.ville ?? '—',
      reseau: v.reseau ?? '—',
      appareil: v.appareil === 'mobile' ? 'Mobile' : 'Ordinateur',
      pages: v.pages.map((p) => PAGES[p] ?? p.split('/').pop()).join(' → '),
      gestes: v.actions.map((a) => GESTES[a] ?? a).join(', ') || '—',
    })),
  );

  protected basculer(e: Event): void {
    const oui = (e.target as HTMLInputElement).checked;
    exclureMoi(oui);
    this.exclu.set(oui);
  }

  protected async remettreAZero(): Promise<void> {
    if (!confirm('Effacer toutes les vues, visiteurs, provenances, gestes et téléchargements de CV comptés ? Les messages sont gardés.')) return;
    this.erreur.set(false);
    try {
      await this.api.remettreStatsAZero();
      this.stats.reload();
    } catch {
      this.erreur.set(true);
    }
  }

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
  protected readonly totalVisiteurs = computed(() =>
    this.stats.hasValue() ? somme(this.stats.value().visiteursParJour.map((j) => j.total)) : 0,
  );
  protected readonly nomLien = signal('');
  protected readonly copie = signal(false);
  /** Lien de suivi du nom saisi (lettres minuscules, chiffres, tirets : ce que l'API accepte). */
  protected readonly lien = computed(() => {
    const ref = this.nomLien().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9_]+/g, '-').slice(0, 40).replace(/^-+|-+$/g, '');
    return ref ? `${location.origin}/?ref=${ref}` : '';
  });

  protected saisirNom(e: Event): void {
    this.nomLien.set((e.target as HTMLInputElement).value);
    this.copie.set(false);
  }

  protected async copier(): Promise<void> {
    await navigator.clipboard.writeText(this.lien());
    this.copie.set(true);
  }

  protected libelleSource(valeur: string): string {
    if (valeur === 'direct') return 'Direct (adresse tapée, favori, application)';
    if (valeur === 'autres') return 'Autres (trop de provenances différentes ce jour-là)';
    return valeur.startsWith('ref:') ? `Lien de suivi ?ref=${valeur.slice(4)}` : valeur;
  }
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
