import { DOCUMENT } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { domainesResource, parcoursResource, PROFIL, projetsResource } from '../api/contenu';
import { EtapeParcours } from '../data/types';
import { Indisponible } from '../erreur/indisponible';
import { textes } from '../i18n/textes';
import { apercuDePartage } from '../mise-en-page/apercu';

const CATEGORIES: EtapeParcours['categorie'][] = ['experience', 'formation', 'formation-complementaire'];

/**
 * CV en ligne : une page mise en forme comme un CV (feuille blanche, quel que soit le thème), construite à partir
 * du contenu du site, donc toujours à jour, en français (/cv) et en anglais (/en/cv). « Enregistrer en PDF » ouvre
 * l'impression du navigateur ; l'en-tête et le pied du site sont masqués à l'impression (print:hidden).
 * Pas de numéro de téléphone : le profil public n'en contient jamais.
 */
@Component({
  selector: 'app-page-cv',
  imports: [RouterLink, Indisponible],
  template: `
    @if (contenu(); as c) {
      <div class="mx-auto max-w-4xl px-4 py-8 print:max-w-none print:p-0">
        <div class="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <a [routerLink]="t().chemins.accueil" class="underline underline-offset-4 hover:text-accent">{{ t().cv.retour }}</a>
          <button type="button" class="bouton bouton-primaire" (click)="imprimer()">{{ t().cv.enregistrer }}</button>
        </div>
        <p class="mb-5 max-w-prose text-sm text-discret print:hidden">{{ t().cv.note }}</p>

        <!-- Feuille : couleurs fixes (blanc sur noir impossible à l'impression), indépendantes du thème jour/nuit. -->
        <article class="bg-white px-8 py-8 text-[0.95rem] leading-relaxed text-slate-900 shadow-sm ring-1 ring-slate-200 print:px-0 print:py-0 print:text-[10pt] print:shadow-none print:ring-0">
          <header>
            <h1 class="font-titre text-3xl font-bold leading-tight print:text-[22pt]">{{ c.profil.nom }}</h1>
            <p class="mt-1 text-lg font-medium text-blue-800 print:text-[12pt]">{{ c.profil.titre }}</p>
            <p class="mt-2 text-sm text-slate-700 print:text-[9.5pt]">
              {{ c.profil.ville }}
              <span aria-hidden="true"> · </span><a [href]="'mailto:' + c.profil.email" class="underline underline-offset-2">{{ c.profil.email }}</a>
              <span aria-hidden="true"> · </span><a [href]="c.profil.linkedin" class="underline underline-offset-2">{{ adresse(c.profil.linkedin) }}</a>
            </p>
          </header>

          <section aria-labelledby="cv-profil" class="mt-5 break-inside-avoid">
            <h2 id="cv-profil" [class]="titreSection">{{ t().cv.profil }}</h2>
            <p class="mt-2">{{ c.profil.accroche }}</p>
          </section>

          @for (groupe of c.groupes; track groupe.categorie) {
            @if (groupe.etapes.length) {
              <section [attr.aria-labelledby]="'cv-' + groupe.categorie" class="mt-5">
                <h2 [id]="'cv-' + groupe.categorie" [class]="titreSection">{{ t().parcours.groupes[groupe.categorie] }}</h2>
                <ul class="mt-2 space-y-3">
                  @for (etape of groupe.etapes; track etape.titre + etape.organisation) {
                    <li class="break-inside-avoid">
                      <p class="flex flex-wrap items-baseline justify-between gap-x-4">
                        <span class="font-semibold">{{ etape.titre }}</span>
                        <span class="text-sm text-slate-700">{{ etape.periode }}</span>
                      </p>
                      <p class="text-sm text-slate-700">{{ etape.organisation }} · {{ etape.lieu }}</p>
                      @if (etape.points.length) {
                        <ul class="mt-1 list-disc space-y-0.5 pl-5">
                          @for (point of etape.points; track point) { <li>{{ point }}</li> }
                        </ul>
                      }
                    </li>
                  }
                </ul>
              </section>
            }
          }

          <section aria-labelledby="cv-competences" class="mt-5">
            <h2 id="cv-competences" [class]="titreSection">{{ t().domaines.titre }}</h2>
            <p class="mt-1 text-xs text-slate-700">{{ t().cv.legende }}</p>
            <ul class="mt-2 space-y-2">
              @for (domaine of c.domaines; track domaine.id) {
                <li class="break-inside-avoid">
                  <p class="font-semibold">{{ domaine.titre }}</p>
                  <!-- Deux colonnes (écran large et impression) : un CV plus court. -->
                  <ul class="mt-0.5 list-disc gap-x-8 space-y-0.5 pl-5 sm:columns-2 print:columns-2">
                    @for (competence of domaine.competences; track competence.texte) {
                      <li class="break-inside-avoid">{{ competence.texte }} <span class="text-sm text-slate-700">({{ t().domaines.statuts[competence.statut].toLowerCase() }})</span></li>
                    }
                  </ul>
                </li>
              }
            </ul>
          </section>

          <section aria-labelledby="cv-projets" class="mt-5">
            <h2 id="cv-projets" [class]="titreSection">{{ t().projets.titre }}</h2>
            <ul class="mt-2 space-y-2">
              @for (projet of c.projets; track projet.slug) {
                <li class="break-inside-avoid">
                  <p>
                    <span class="font-semibold">{{ projet.nom }}</span>
                    <span class="text-sm text-slate-700"> — {{ statutProjet(projet) }}@if (projet.lien) { · {{ t().cv.enLigne }} : {{ adresse(projet.lien) }} }</span>
                  </p>
                  <p>{{ projet.resume }}</p>
                </li>
              }
            </ul>
          </section>
        </article>
      </div>
    } @else if (indisponible()) {
      <app-indisponible />
    }
  `,
})
export class PageCv {
  private readonly profil = inject(PROFIL);
  private readonly domaines = domainesResource();
  private readonly projets = projetsResource();
  private readonly parcours = parcoursResource();
  private readonly document = inject(DOCUMENT);
  protected readonly t = textes();
  protected readonly titreSection =
    'border-b border-slate-300 pb-1 text-sm font-bold uppercase tracking-wide text-blue-800 print:text-[10pt]';

  protected readonly indisponible = computed(() =>
    [this.profil, this.domaines, this.projets, this.parcours].some((r) => r.error()),
  );
  protected readonly contenu = computed(() => {
    if (!(this.profil.hasValue() && this.domaines.hasValue() && this.projets.hasValue() && this.parcours.hasValue())) {
      return undefined;
    }
    const parcours = this.parcours.value();
    return {
      profil: this.profil.value(),
      domaines: this.domaines.value(),
      projets: this.projets.value(),
      groupes: CATEGORIES.map((categorie) => ({ categorie, etapes: parcours.filter((e) => e.categorie === categorie) })),
    };
  });

  constructor() {
    // Même contenu que l'accueil : on garde la page de recherche sur l'accueil et les projets.
    const meta = inject(Meta);
    meta.updateTag({ name: 'robots', content: 'noindex' });
    inject(DestroyRef).onDestroy(() => meta.removeTag('name="robots"'));
    const apercu = apercuDePartage();
    effect(() => apercu(this.t().cv.onglet, this.t().cv.description));
  }

  /** Adresse sans « https:// » ni « www. » ni « / » final, pour l'affichage. */
  protected adresse(url: string): string {
    return url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
  }

  protected statutProjet(projet: { type: string; statut: string | null; lien: string | null }): string {
    const code = projet.type === 'lab' ? 'lab' : (projet.statut ?? (projet.lien ? 'en-ligne' : 'interne'));
    return this.t().projets.statuts[code as 'lab' | 'en-ligne' | 'en-developpement' | 'interne'];
  }

  protected imprimer(): void {
    this.document.defaultView?.print();
  }
}
