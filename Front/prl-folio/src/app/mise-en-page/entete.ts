import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PROFIL } from '../api/contenu';

@Component({
  selector: 'app-entete',
  imports: [RouterLink],
  template: `
    <div class="filet-t568b" aria-hidden="true"></div>
    <header class="border-b border-trait bg-surface">
      <!-- Premier élément focalisable de la page, placé dans un repère (règle axe « region »). -->
      <a
        [routerLink]="[]"
        fragment="contenu"
        class="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-10 focus:rounded focus:bg-surface focus:px-3 focus:py-2 focus:font-medium focus:text-accent"
        >Aller au contenu</a
      >
      <!-- Ordre du DOM = ordre visuel à toutes les largeurs : nom, navigation, CV (pas de classe « order »). -->
      <div class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-4 sm:px-6">
        <!-- Profil absent (chargement, API en erreur) : ni nom ni CV, plutôt qu'un lien vide. -->
        @if (profil.hasValue()) {
          <a routerLink="/" class="w-full leading-tight md:w-auto">
            <span class="block text-lg font-semibold tracking-tight">{{ profil.value().nom }}</span>
            <span class="hidden text-sm text-discret sm:block">{{ profil.value().titre }}</span>
          </a>
        }
        <nav aria-label="Navigation principale" class="flex-1 md:flex-none">
          <ul class="flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem]">
            @for (lien of liens; track lien.fragment) {
              <li>
                <a routerLink="/" [fragment]="lien.fragment" class="text-discret underline-offset-4 hover:text-encre hover:underline">{{ lien.libelle }}</a>
              </li>
            }
          </ul>
        </nav>
        @if (profil.hasValue()) {
          <a [href]="profil.value().cv" download class="shrink-0 rounded border border-accent bg-accent px-3 py-1.5 text-sm font-medium text-sur-accent"
            >CV<span class="sr-only"> au format PDF</span></a
          >
        }
      </div>
    </header>
  `,
})
export class Entete {
  protected readonly profil = inject(PROFIL);
  protected readonly liens = [
    { fragment: 'domaines', libelle: 'Domaines' },
    { fragment: 'projets', libelle: 'Projets' },
    { fragment: 'parcours', libelle: 'Parcours' },
    { fragment: 'contact', libelle: 'Contact' },
  ];
}
