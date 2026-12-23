import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Domaine, IdDomaine, LIBELLES_STATUT, Projet, StatutCompetence } from '../data/types';
import { textes } from '../i18n/textes';
import { Icone, NomIcone } from '../mise-en-page/icone';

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
  imports: [RouterLink, Icone],
  template: `
    <section id="domaines" tabindex="-1" aria-labelledby="titre-domaines" class="border-t border-trait outline-none">
      <div class="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <h2 id="titre-domaines" class="text-3xl font-bold sm:text-4xl">{{ t().domaines.titre }}</h2>

        <!-- Légende des statuts : la même pastille est reprise devant chaque compétence. -->
        <ul class="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-discret" [attr.aria-label]="t().domaines.legende">
          @for (s of statuts(); track s) {
            <li class="inline-flex items-center gap-2"><span aria-hidden="true" [class]="'inline-block size-2.5 rounded-full ' + pastilles[s]"></span>{{ t().domaines.statuts[s] }}</li>
          }
        </ul>

        <ul class="mt-8 grid gap-5 md:grid-cols-2">
          @for (domaine of avecPreuves(); track domaine.id) {
            <li class="carte carte-interactive apparition flex flex-col p-6">
              <div class="flex items-center gap-3">
                <span class="inline-flex size-11 items-center justify-center rounded-xl bg-nuit text-white">
                  <app-icone [nom]="icones[domaine.id] ?? 'reseau'" [taille]="22" />
                </span>
                <h3 class="text-xl font-semibold">{{ domaine.titre }}</h3>
              </div>
              <p class="mt-4 text-discret">{{ domaine.resume }}</p>
              <ul class="mb-6 mt-5 flex flex-wrap gap-2">
                @for (c of domaine.competences; track c.texte) {
                  <li class="badge">
                    <span aria-hidden="true" [class]="'inline-block size-2 shrink-0 rounded-full ' + pastilles[c.statut]"></span>
                    {{ c.texte }}<span class="sr-only"> ({{ t().domaines.statuts[c.statut].toLowerCase() }})</span>
                  </li>
                }
              </ul>
              @if (domaine.preuves.length) {
                <ul class="mt-auto flex flex-wrap gap-x-5 gap-y-1 border-t border-trait pt-4 text-sm">
                  @for (projet of domaine.preuves; track projet.slug) {
                    <li>
                      <a [routerLink]="[t().chemins.projets, projet.slug]" class="inline-flex items-center gap-1 font-medium text-accent hover:underline underline-offset-4"
                        ><span class="sr-only">{{ t().domaines.voirPreuve }}</span>{{ projet.nom }}<app-icone nom="fleche" [taille]="15" /></a>
                    </li>
                  }
                </ul>
              }
            </li>
          }
        </ul>
      </div>
    </section>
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
