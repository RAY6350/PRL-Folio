import { afterNextRender, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PROFIL } from '../api/contenu';
import { estProprietaire } from '../api/mesure-vues';
import { equivalent, LangueCourante } from '../i18n/langue';
import { textes } from '../i18n/textes';
import { Icone } from './icone';
import { Theme } from './theme';

// Dans l'ordre de la page : le repérage de la section active s'appuie dessus.
export const SECTIONS = ['a-propos', 'domaines', 'parcours', 'projets', 'labs', 'formation', 'contact'] as const;

@Component({
  selector: 'app-entete',
  imports: [RouterLink, Icone],
  // « contents » : sans boîte propre, l'en-tête collant reste en haut pendant tout le défilement de la page.
  host: { class: 'contents print:hidden' },
  template: `
    <header class="sticky top-0 z-40 border-b border-trait bg-surface/85 backdrop-blur-md">
      <!-- Premier élément focalisable de la page, placé dans un repère (règle axe « region »). -->
      <a
        [routerLink]="[]"
        fragment="contenu"
        class="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2 focus:font-medium focus:text-accent"
        >{{ t().entete.allerAuContenu }}</a
      >
      <!-- Ordre du DOM = ordre visuel à toutes les largeurs : nom, navigation, actions (pas de classe « order »). -->
      <div class="mx-auto flex max-w-6xl items-center gap-x-3 px-4 py-3 sm:gap-x-4 sm:px-6">
        <!-- Profil absent (chargement, API en erreur) : ni nom ni CV, plutôt qu'un lien vide. -->
        @if (profil.hasValue()) {
          <a [routerLink]="t().chemins.accueil" class="mr-auto min-w-0 leading-tight">
            <span class="block font-titre text-sm font-semibold tracking-tight sm:truncate sm:text-base">{{ profil.value().nom }}</span>
            <span class="hidden truncate text-xs text-discret sm:block lg:hidden">{{ profil.value().titre }}</span>
          </a>
        }
        <!-- Mobile : panneau déroulant sous l'en-tête (position absolue, l'ordre du DOM ne change pas). -->
        <nav id="navigation-principale" [attr.aria-label]="t().entete.navigation"
          class="absolute inset-x-0 top-full border-b border-trait bg-surface px-4 py-3 shadow-lg lg:static lg:block lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none"
          [class.hidden]="!menuOuvert()">
          <ul class="mx-auto flex max-w-6xl flex-col gap-1 lg:flex-row lg:gap-0">
            @for (lien of liens; track lien.fragment) {
              <li>
                <a [routerLink]="t().chemins.accueil" [fragment]="lien.fragment" (click)="menuOuvert.set(false)"
                  [attr.aria-current]="active() === lien.fragment ? 'location' : null"
                  class="block rounded-lg px-3 py-2 text-sm font-medium text-discret transition-colors hover:text-encre lg:px-2 xl:px-2.5 aria-[current=location]:bg-relief aria-[current=location]:text-encre"
                  >{{ t().entete.liens[lien.fragment] }}</a>
              </li>
            }
            <!-- Raccourci visible seulement sur les appareils du propriétaire (déjà connectés à l'administration). -->
            @if (proprietaire()) {
              <li>
                <a routerLink="/admin" (click)="menuOuvert.set(false)"
                  class="block rounded-lg px-3 py-2 text-sm font-semibold text-accent transition-colors hover:bg-relief lg:px-2">Admin</a>
              </li>
            }
          </ul>
        </nav>
        <div class="flex shrink-0 items-center gap-2" [class.mr-auto]="!profil.hasValue()">
          <!-- Même page dans l'autre langue (sinon son accueil). Libellé lu dans la langue visée. -->
          <a [routerLink]="autreAdresse()" [attr.hreflang]="t().autreLangue.lang" [attr.lang]="t().autreLangue.lang"
            class="inline-flex h-10 items-center justify-center rounded-lg border border-trait px-3 text-sm font-semibold text-discret transition-colors hover:text-encre"
            >{{ t().autreLangue.code }}<span class="sr-only"> — {{ t().autreLangue.libelle }}</span></a
          >
          <button type="button" (click)="theme.basculer()" [attr.aria-pressed]="theme.actuel() === 'sombre'"
            class="inline-flex size-10 items-center justify-center rounded-lg border border-trait text-discret transition-colors hover:text-encre">
            <span class="sr-only">{{ t().entete.themeNuit }}</span>
            @if (theme.actuel() === 'sombre') {
              <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
            } @else {
              <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/></svg>
            }
          </button>
          @if (profil.hasValue()) {
            <a [href]="profil.value().cv" download class="bouton bouton-primaire px-3.5 py-2 text-sm"
              ><app-icone nom="telecharger" [taille]="16" />CV<span class="sr-only">{{ t().pdf }}{{ profil.value().cvLangue === t().lang ? '' : t().cvAutreLangue }}</span></a
            >
          }
          <button type="button" class="inline-flex size-10 items-center justify-center rounded-lg border border-trait lg:hidden"
            [attr.aria-expanded]="menuOuvert()" aria-controls="navigation-principale" (click)="menuOuvert.set(!menuOuvert())">
            <span class="sr-only">{{ t().entete.menu }}</span>
            <app-icone [nom]="menuOuvert() ? 'fermer' : 'menu'" [taille]="20" />
          </button>
        </div>
      </div>
    </header>
  `,
})
export class Entete {
  protected readonly profil = inject(PROFIL);
  protected readonly theme = inject(Theme);
  protected readonly menuOuvert = signal(false);
  protected readonly proprietaire = signal(false);
  /** Section de l'accueil actuellement à l'écran (navigateur seulement). */
  protected readonly active = signal<string | null>(null);
  protected readonly liens = SECTIONS.map((fragment) => ({ fragment }));
  protected readonly t = textes();
  private readonly langue = inject(LangueCourante);
  protected readonly autreAdresse = computed(() => {
    const versions = equivalent(this.langue.url());
    const autre = this.langue.actuelle() === 'en' ? 'fr' : 'en';
    return versions?.[autre] ?? (autre === 'en' ? '/en' : '/');
  });

  constructor() {
    const detruire = inject(DestroyRef);
    // Section active : la dernière dont le haut est passé sous l'en-tête. Écoute passive, calcul une fois par image.
    afterNextRender(() => {
      // Lu après l'affichage : le rendu serveur ne connaît pas l'appareil.
      this.proprietaire.set(estProprietaire());
      let enAttente = false;
      const calculer = () => {
        enAttente = false;
        const seuil = 120;
        let courante: string | null = null;
        for (const id of SECTIONS) {
          const el = document.getElementById(id);
          if (el && el.getBoundingClientRect().top <= seuil) courante = id;
        }
        this.active.set(courante);
      };
      const auDefilement = () => {
        if (!enAttente) {
          enAttente = true;
          requestAnimationFrame(calculer);
        }
      };
      window.addEventListener('scroll', auDefilement, { passive: true });
      detruire.onDestroy(() => window.removeEventListener('scroll', auDefilement));
      calculer();
    });
  }
}
