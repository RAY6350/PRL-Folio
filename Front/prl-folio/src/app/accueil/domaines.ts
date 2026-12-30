import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Domaine, IdDomaine, LIBELLES_STATUT, Projet, StatutCompetence } from '../data/types';
import { textes } from '../i18n/textes';
import { Icone, NomIcone } from '../mise-en-page/icone';
import { Section } from '../mise-en-page/section';

const ICONES: Record<IdDomaine, NomIcone> = {
  reseau: 'reseau',
  systemes: 'serveur',
  'devops-web': 'branche',
  supervision: 'activite',
};

/** Pastille de statut : la forme (pleine, creuse, pointillée) porte l'info en plus de la couleur. */
const PASTILLES: Record<StatutCompetence, string> = {
  production: 'bg-accent',
  lab: 'border-2 border-accent bg-surface',
  apprentissage: 'border-2 border-dashed border-discret bg-surface',
};

@Component({
  selector: 'app-domaines',
  imports: [RouterLink, Icone, Section],
  template: `
    <app-section ancre="domaines" [titre]="t().domaines.titre">
      <!-- Légende des statuts : la même pastille est reprise devant chaque compétence. -->
      <ul class="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-discret" [attr.aria-label]="t().domaines.legende">
        @for (s of statuts(); track s) {
          <li class="inline-flex items-center gap-2"><span aria-hidden="true" [class]="'inline-block size-2.5 rounded-full ' + pastilles[s]"></span>{{ t().domaines.statuts[s] }}</li>
        }
      </ul>

      <!-- Une ligne par domaine : ce que je fais à gauche, les outils et leur statut à droite. -->
      <ul class="carte mt-8 divide-y divide-trait">
        @for (domaine of avecPreuves(); track domaine.id) {
          <li class="grid gap-6 p-5 sm:p-8 lg:grid-cols-[22rem_1fr] lg:gap-10">
            <div>
              <h3 class="flex items-center gap-3 text-xl font-semibold">
                <app-icone class="text-accent" [nom]="icones[domaine.id] ?? 'reseau'" [taille]="22" />{{ domaine.titre }}
              </h3>
              <p class="mt-3 text-[0.95rem] text-discret">{{ domaine.resume }}</p>
              @if (domaine.preuves.length) {
                <ul class="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  @for (projet of domaine.preuves; track projet.slug) {
                    <li>
                      <a [routerLink]="[t().chemins.projets, projet.slug]" class="inline-flex items-center gap-1 font-medium text-accent underline-offset-4 hover:underline"
                        ><span class="sr-only">{{ t().domaines.voirPreuve }}</span>{{ projet.nom }}<app-icone nom="fleche" [taille]="15" /></a>
                    </li>
                  }
                </ul>
              }
            </div>
            <ul class="grid content-start gap-2 sm:grid-cols-2">
              @for (c of domaine.competences; track c.texte) {
                <li class="flex items-start gap-2.5 rounded-lg border border-trait bg-fond px-3 py-2.5 text-sm">
                  <span aria-hidden="true" [class]="'mt-1.5 inline-block size-2 shrink-0 rounded-full ' + pastilles[c.statut]"></span>
                  <span>{{ c.texte }}<span class="sr-only"> ({{ t().domaines.statuts[c.statut].toLowerCase() }})</span></span>
                </li>
              }
            </ul>
          </li>
        }
      </ul>

      <!-- La chaîne de supervision : un enchaînement, sans chiffres ni voyants inventés. -->
      <h3 class="mt-14 text-xl font-semibold">{{ t().domaines.chaine.titre }}</h3>
      <ol class="mt-5 grid gap-3 md:grid-cols-4 md:gap-6">
        @for (etape of t().domaines.chaine.etapes; track etape.titre; let dernier = $last) {
          <li class="relative rounded-[0.875rem] border border-trait bg-surface p-4">
            <p class="font-semibold">{{ etape.titre }}</p>
            <p class="mt-1 text-sm text-discret">{{ etape.detail }}</p>
            @if (!dernier) {
              <span aria-hidden="true" class="absolute -right-[1.15rem] top-1/2 hidden -translate-y-1/2 text-discret md:block"><app-icone nom="fleche" [taille]="14" /></span>
            }
          </li>
        }
      </ol>
    </app-section>
  `,
})
export class Domaines {
  readonly domaines = input.required<Domaine[]>();
  readonly projets = input.required<Projet[]>();

  protected readonly icones = ICONES;
  protected readonly pastilles = PASTILLES;
  protected readonly t = textes();
  // Légende : les seuls statuts présents dans les compétences.
  protected readonly statuts = computed(() => (Object.keys(LIBELLES_STATUT) as StatutCompetence[])
    .filter((s) => this.domaines().some((d) => d.competences.some((c) => c.statut === s))));

  // Preuves = slugs : on garde les projets publiés, dans l'ordre donné.
  protected readonly avecPreuves = computed(() =>
    this.domaines().map((d) => ({ ...d, preuves: d.preuves.flatMap((s) => this.projets().find((p) => p.slug === s) ?? []) })),
  );
}
