import { NgOptimizedImage } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Projet } from '../data/types';
import { Icone } from '../mise-en-page/icone';
import { textes } from '../i18n/textes';
import { Schema } from './schema';
import { lab, Langue } from './schemas';

const PASTILLES = {
  'en-ligne': 'bg-succes',
  'en-developpement': 'bg-amber-500',
  interne: 'bg-discret',
  lab: 'border-2 border-accent bg-surface',
};

/**
 * Carte d'un projet en production ou d'un laboratoire. En tête : la capture réelle ; à défaut le schéma de
 * principe du lab ; à défaut un panneau au nom du projet. Les labs ont une bordure pointillée pour ne
 * jamais être confondus avec un projet en production.
 */
@Component({
  selector: 'app-carte-projet',
  imports: [NgOptimizedImage, RouterLink, Icone, Schema],
  host: { class: 'block h-full' },
  template: `
    @let p = projet();
    <article class="carte carte-interactive flex h-full flex-col overflow-hidden" [class.border-dashed]="estLab()">
      <div class="relative w-full overflow-hidden border-b border-trait" [class]="estLab() ? 'h-64 px-3 pb-3 pt-12' : 'aspect-[16/10]'">
        @if (p.captures[0]; as capture) {
          <img [ngSrc]="capture.src" [width]="capture.largeur" [height]="capture.hauteur" [alt]="capture.alt"
            class="h-full w-full object-cover object-top" />
        } @else if (diagramme(); as diagramme) {
          <app-schema class="h-full" [diagramme]="diagramme" />
        } @else {
          <!-- Pas encore de capture : panneau sobre (décoratif, le nom est répété dans le titre). -->
          <div aria-hidden="true" class="flex h-full w-full flex-col items-center justify-center gap-3 bg-nuit text-white">
            <app-icone [nom]="estLab() ? 'labo' : 'mallette'" [taille]="34" />
            <span class="font-mono text-sm text-white/80">{{ p.nom }}</span>
          </div>
        }
        <span class="badge absolute left-3 top-3 border-transparent bg-surface/95 text-[0.75rem] font-medium shadow-sm">
          <span aria-hidden="true" [class]="'inline-block size-2 rounded-full ' + pastille()"></span>{{ statut() }}
        </span>
      </div>

      <div class="flex flex-1 flex-col p-5">
        <h3 class="text-lg font-semibold">
          <a [routerLink]="[t().chemins.projets, p.slug]" class="underline-offset-4 hover:text-accent hover:underline">{{ p.nom }}</a>
        </h3>
        <p class="mt-2 text-discret">{{ p.resume }}</p>
        @if (p.realisations[0]; as contribution) {
          <p class="mt-3 text-sm"><span class="font-semibold">{{ estLab() ? t().projets.misEnPlace : t().projets.contribution }}{{ t().lang === 'fr' ? ' :' : ':' }}</span> {{ contribution }}</p>
        }
        <ul class="mt-4 flex flex-wrap gap-1.5" [attr.aria-label]="t().projets.technologies">
          @for (techno of p.stack; track techno) {
            <li class="badge font-mono text-[0.72rem]">{{ techno }}</li>
          }
        </ul>
        @if (suite().length) {
          <!-- Détails sur place, sans quitter la page : élément natif, utilisable au clavier. -->
          <details class="mt-4 border-t border-trait pt-3 text-sm">
            <summary class="cursor-pointer font-medium">{{ titreSuite() }}</summary>
            <ul class="mt-2 list-disc space-y-1 pl-5 text-discret">
              @for (point of suite(); track point) { <li>{{ point }}</li> }
            </ul>
          </details>
        }
        <div class="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-5 text-sm font-medium">
          <a [routerLink]="[t().chemins.projets, p.slug]" class="inline-flex items-center gap-1 text-accent underline-offset-4 hover:underline"
            >{{ t().projets.details }}<span class="sr-only">{{ t().lang === 'fr' ? ' :' : ':' }} {{ p.nom }}</span><app-icone nom="fleche" [taille]="15" /></a>
          @if (p.lien; as lien) {
            <a [href]="lien" target="_blank" rel="noopener" data-mesure="site" class="inline-flex items-center gap-1 text-accent underline-offset-4 hover:underline"
              >{{ t().projets.voirSite }}<span class="sr-only"> {{ p.nom }}{{ t().nouvelOnglet }}</span><app-icone nom="lienExterne" [taille]="14" /></a>
          }
        </div>
      </div>
    </article>
  `,
})
export class CarteProjet {
  readonly projet = input.required<Projet>();

  protected readonly estLab = computed(() => this.projet().type === 'lab');
  /** Statut saisi dans l'admin ; à défaut, déduit du lien public. */
  private readonly code = computed(() =>
    this.estLab() ? 'lab' : (this.projet().statut ?? (this.projet().lien ? 'en-ligne' : 'interne')),
  );
  protected readonly t = textes();
  protected readonly diagramme = computed(() => (this.estLab() ? lab(this.projet().slug, this.t().lang as Langue) : undefined));
  /** Exploitation si elle est décrite, sinon la suite des réalisations (la première est déjà sur la carte). */
  protected readonly suite = computed(() => {
    const { exploitation, realisations } = this.projet();
    return exploitation.length ? exploitation : realisations.slice(1);
  });
  protected readonly titreSuite = computed(() => {
    const t = this.t().projet;
    return this.projet().exploitation.length ? t.exploitation : this.estLab() ? t.labRealisations : t.realisations;
  });
  protected readonly statut = computed(() => this.t().projets.statuts[this.code()]);
  protected readonly pastille = computed(() => PASTILLES[this.code()]);
}
