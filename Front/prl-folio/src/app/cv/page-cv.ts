import { DOCUMENT } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, input } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { domainesResource, parcoursResource, PROFIL, projetsResource } from '../api/contenu';
import { EtapeParcours, IdDomaine, StatutCompetence } from '../data/types';
import { Indisponible } from '../erreur/indisponible';
import { textes } from '../i18n/textes';
import { apercuDePartage } from '../mise-en-page/apercu';

export type Orientation = 'reseau' | 'devops';

const CATEGORIES: EtapeParcours['categorie'][] = ['experience', 'formation', 'formation-complementaire'];

/**
 * Deux présentations du MÊME contenu : seuls l'ordre des compétences et des projets, le titre et le résumé changent.
 * Rien n'est retiré : aucune compétence n'est cachée ni inventée. Un domaine ou un projet absent de ces listes
 * (ajouté plus tard dans l'administration) vient après les autres.
 */
const ORDRE_DOMAINES: Record<Orientation, IdDomaine[]> = {
  reseau: ['reseau', 'supervision', 'systemes', 'devops-web'],
  devops: ['devops-web', 'systemes', 'supervision', 'reseau'],
};
const ORDRE_PROJETS: Record<Orientation, string[]> = {
  reseau: ['lab-mikrotik-cisco', 'lab-supervision-linux', 'lab-active-directory', 'aga', 'ansg', 'gestion-rh'],
  devops: ['prl-folio', 'aga', 'ansg', 'gestion-rh', 'lab-supervision-linux', 'lab-active-directory', 'lab-mikrotik-cisco'],
};

const trier = <T>(liste: T[], cle: (x: T) => string, ordre: string[]): T[] => {
  const rang = (x: T) => {
    const i = ordre.indexOf(cle(x));
    return i === -1 ? ordre.length : i;
  };
  return [...liste].sort((a, b) => rang(a) - rang(b));
};

/** Pastille de statut : la forme (pleine, creuse, pointillée) porte l'info en plus de la couleur, comme sur le site. */
const PASTILLES: Record<StatutCompetence, string> = {
  production: 'bg-marque',
  lab: 'border-2 border-marque bg-white',
  apprentissage: 'border-2 border-dashed border-neutral-500 bg-white',
};

/**
 * CV en ligne : une feuille construite à partir du contenu du site, donc toujours à jour, en français (/cv,
 * /cv/devops) et en anglais (/en/cv, /en/cv/devops). « Enregistrer en PDF » ouvre l'impression du navigateur ;
 * l'en-tête et le pied du site sont masqués à l'impression (print:hidden). La feuille a ses propres couleurs :
 * elle est la même en thème jour et nuit, et lisible sur papier. Pas de numéro de téléphone : le profil public
 * n'en contient jamais.
 */
@Component({
  selector: 'app-page-cv',
  imports: [RouterLink, Indisponible],
  template: `
    @if (contenu(); as c) {
      <div class="mx-auto max-w-4xl px-4 py-8 print:max-w-none print:p-0">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <a [routerLink]="t().chemins.accueil" class="underline underline-offset-4 hover:text-accent">{{ t().cv.retour }}</a>
          <button type="button" class="bouton bouton-primaire" data-mesure="pdf" (click)="imprimer()">{{ t().cv.enregistrer }}</button>
        </div>

        <!-- Choix de la version : mêmes données, présentées pour les réseaux ou pour le DevOps. -->
        <nav [attr.aria-label]="t().cv.choix" class="mb-3 flex flex-wrap gap-2 print:hidden">
          @for (o of orientations; track o.id) {
            <a [routerLink]="o.id === 'reseau' ? t().chemins.cv : t().chemins.cvDevops"
              [attr.aria-current]="o.id === orientation() ? 'page' : null"
              class="rounded-full border border-trait px-4 py-1.5 text-sm font-medium hover:border-accent hover:text-accent aria-[current=page]:border-accent aria-[current=page]:bg-accent aria-[current=page]:text-sur-accent aria-[current=page]:hover:text-sur-accent"
              >{{ t().cv.orientations[o.id].libelle }}</a>
          }
        </nav>
        <p class="mb-5 max-w-prose text-sm text-discret print:hidden">{{ t().cv.note }}</p>

        <article class="overflow-hidden bg-white text-[0.95rem] leading-relaxed text-neutral-900 shadow-md ring-1 ring-neutral-200 [print-color-adjust:exact] print:text-[8.8pt] print:leading-snug print:shadow-none print:ring-0">
          <!-- Même structure que le CV PDF : colonne grise à gauche (photo, contact, compétences, langues),
               nom, titre et parcours à droite. Le contenu principal vient d'abord dans le HTML (lecture, logiciels de tri) ;
               la colonne se place à gauche par la grille. -->
          <div class="grid md:grid-cols-[17rem_1fr] print:grid-cols-[56mm_1fr]">
            <div class="min-w-0 px-8 py-8 md:col-start-2 md:row-start-1 print:col-start-2 print:row-start-1 print:px-5 print:py-0">
              <h1 class="font-titre text-3xl font-bold uppercase leading-tight tracking-wide text-[#161616] print:text-[20pt]">{{ c.profil.nom }}</h1>
              <p id="cv-titre" class="mt-1 text-lg font-semibold text-marque print:text-[12pt]">{{ c.titre }}</p>
              <p id="cv-resume" class="mt-3 text-neutral-800">{{ c.resume }}</p>

              <div class="mt-6 space-y-6 print:mt-3 print:space-y-3">
                @for (groupe of c.groupes; track groupe.categorie) {
                  @if (groupe.etapes.length) {
                    <section [attr.aria-labelledby]="'cv-' + groupe.categorie">
                      <h2 [id]="'cv-' + groupe.categorie" [class]="titreSection">{{ t().parcours.groupes[groupe.categorie] }}</h2>
                      <!-- Frise : trait vertical et un point par étape. -->
                      <ul class="mt-3 ml-1.5 space-y-4 border-l-2 border-neutral-300 print:mt-2 print:space-y-2">
                        @for (etape of groupe.etapes; track etape.titre + etape.organisation) {
                          <li class="relative break-inside-avoid pl-5">
                            <span aria-hidden="true" class="absolute -left-[7px] top-[0.45em] size-3 rounded-full bg-[#161616] ring-2 ring-white"></span>
                            <p class="font-semibold leading-snug">{{ etape.titre }}</p>
                            <p class="text-sm text-neutral-700">
                              <span class="text-neutral-600">{{ etape.periode }}</span>
                              <span aria-hidden="true"> · </span><span class="font-medium text-neutral-900">{{ etape.organisation }}</span>
                              <span aria-hidden="true"> · </span>{{ etape.lieu }}
                            </p>
                            @if (etape.points.length) {
                              <ul class="mt-1 list-disc space-y-0.5 pl-5 marker:text-marque">
                                @for (point of etape.points; track point) { <li>{{ point }}</li> }
                              </ul>
                            }
                          </li>
                        }
                      </ul>
                    </section>
                  }
                }

                <section aria-labelledby="cv-projets">
                  <h2 id="cv-projets" [class]="titreSection">{{ t().projets.titre }}</h2>
                  <ul class="mt-3 ml-1.5 space-y-3 border-l-2 border-neutral-300 print:mt-2 print:space-y-1">
                    @for (projet of c.projets; track projet.slug) {
                      <li class="relative break-inside-avoid pl-5">
                        <span aria-hidden="true" class="absolute -left-[7px] top-[0.45em] size-3 rounded-full bg-[#161616] ring-2 ring-white"></span>
                        <p class="leading-snug">
                          <span class="font-semibold">{{ projet.nom }}</span>
                          <span class="text-sm text-neutral-700"> — {{ statutProjet(projet) }}@if (projet.lien) { · {{ t().cv.enLigne }} : {{ adresse(projet.lien) }} }</span>
                        </p>
                        <p class="text-sm print:hidden">{{ projet.resume }}</p>
                      </li>
                    }
                  </ul>
                </section>
              </div>
            </div>

            <aside class="min-w-0 bg-neutral-100 pb-8 md:col-start-1 md:row-start-1 print:col-start-1 print:row-start-1 print:pb-3">
              <!-- Bande sombre en biais, avec la photo qui la chevauche. -->
              <div class="h-24 print:h-16 bg-[#161616] [clip-path:polygon(0_0,100%_0,100%_40%,0_100%)]"></div>
              <img [src]="c.profil.photo.src" [width]="c.profil.photo.largeur" [height]="c.profil.photo.hauteur" [alt]="c.profil.photo.alt"
                class="relative -mt-14 mx-auto size-32 rounded-full border-4 border-white bg-white object-cover shadow print:size-[26mm]" />

              <div class="space-y-5 px-6 pt-5 print:space-y-3 print:px-3 print:pt-3">
                <section aria-labelledby="cv-contact">
                  <h2 id="cv-contact" [class]="titreSection">{{ t().cv.contact }}</h2>
                  <ul class="mt-2 space-y-1 text-sm break-words">
                    <li>{{ c.profil.ville }}</li>
                    <li><a [href]="'mailto:' + c.profil.email" class="underline underline-offset-2">{{ c.profil.email }}</a></li>
                    <li><a [href]="c.profil.linkedin" class="underline underline-offset-2">{{ adresse(c.profil.linkedin) }}</a></li>
                  </ul>
                </section>

                <section aria-labelledby="cv-competences">
                  <h2 id="cv-competences" [class]="titreSection">{{ t().domaines.titre }}</h2>
                  <div class="mt-2 space-y-3 print:space-y-2">
                    @for (domaine of c.domaines; track domaine.id) {
                      <div class="break-inside-avoid">
                        <h3 class="text-sm font-semibold text-neutral-900">{{ domaine.titre }}</h3>
                        <ul class="mt-1 space-y-1 text-[0.85rem] leading-snug print:space-y-0 print:text-[7.8pt]">
                          @for (competence of domaine.competences; track competence.texte) {
                            <li class="flex gap-2">
                              <span aria-hidden="true" [class]="'mt-[0.35em] inline-block size-2 shrink-0 rounded-full ' + pastilles[competence.statut]"></span>
                              <span>{{ competence.texte }}<span class="sr-only"> ({{ t().domaines.statuts[competence.statut].toLowerCase() }})</span></span>
                            </li>
                          }
                        </ul>
                      </div>
                    }
                  </div>
                  <!-- Légende des pastilles. -->
                  <p class="mt-4 border-t border-neutral-300 pt-2 text-xs text-neutral-700">{{ t().cv.legende }}</p>
                  <ul class="mt-1 space-y-1 text-xs text-neutral-700">
                    @for (statut of c.statuts; track statut) {
                      <li class="flex items-center gap-2"><span aria-hidden="true" [class]="'inline-block size-2 shrink-0 rounded-full ' + pastilles[statut]"></span>{{ t().domaines.statuts[statut] }}</li>
                    }
                  </ul>
                </section>

                <section aria-labelledby="cv-langues">
                  <h2 id="cv-langues" [class]="titreSection">{{ t().cv.langues }}</h2>
                  <ul class="mt-2 space-y-1 text-sm">
                    @for (langue of t().cv.languesListe; track langue.nom) {
                      <li><span class="font-semibold">{{ langue.nom }}</span> <span class="text-neutral-700">— {{ langue.niveau }}</span></li>
                    }
                  </ul>
                </section>
              </div>
            </aside>
          </div>
        </article>
      </div>
    } @else if (indisponible()) {
      <app-indisponible />
    }
  `,
})
export class PageCv {
  /** Fourni par la route (data) : « reseau » (par défaut) ou « devops ». */
  readonly orientation = input<Orientation>('reseau');

  private readonly profil = inject(PROFIL);
  private readonly domaines = domainesResource();
  private readonly projets = projetsResource();
  private readonly parcours = parcoursResource();
  private readonly document = inject(DOCUMENT);
  protected readonly t = textes();
  protected readonly orientations: { id: Orientation }[] = [{ id: 'reseau' }, { id: 'devops' }];
  protected readonly pastilles = PASTILLES;
  protected readonly titreSection =
    'border-b-2 border-[#161616] pb-1 text-sm font-bold uppercase tracking-wider text-[#161616] print:text-[9.5pt]';

  protected readonly indisponible = computed(() =>
    [this.profil, this.domaines, this.projets, this.parcours].some((r) => r.error()),
  );
  protected readonly contenu = computed(() => {
    if (!(this.profil.hasValue() && this.domaines.hasValue() && this.projets.hasValue() && this.parcours.hasValue())) {
      return undefined;
    }
    const parcours = this.parcours.value();
    const orientation = this.orientation();
    const presentation = this.t().cv.orientations[orientation];
    return {
      profil: this.profil.value(),
      // Réseaux : titre « Administrateur Systèmes et Réseaux » ; DevOps : le titre du profil (qui dit « orientation DevOps »).
      titre: presentation.titre || this.profil.value().titre,
      resume: presentation.resume,
      domaines: trier(this.domaines.value(), (d) => d.id, ORDRE_DOMAINES[orientation]),
      // Légende : les seuls statuts présents dans les compétences.
      statuts: (Object.keys(PASTILLES) as StatutCompetence[])
        .filter((s) => this.domaines.value()!.some((d) => d.competences.some((comp) => comp.statut === s))),
      projets: trier(this.projets.value(), (p) => p.slug, ORDRE_PROJETS[orientation]),
      groupes: CATEGORIES.map((categorie) => ({ categorie, etapes: parcours.filter((e) => e.categorie === categorie) })),
    };
  });

  constructor() {
    // Même contenu que l'accueil : on garde la page de recherche sur l'accueil et les projets.
    const meta = inject(Meta);
    meta.updateTag({ name: 'robots', content: 'noindex' });
    inject(DestroyRef).onDestroy(() => meta.removeTag('name="robots"'));
    const apercu = apercuDePartage();
    effect(() => apercu(`${this.t().cv.onglet} — ${this.t().cv.orientations[this.orientation()].libelle}`, this.t().cv.description));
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
