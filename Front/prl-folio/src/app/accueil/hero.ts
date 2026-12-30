import { NgOptimizedImage } from '@angular/common';
import { Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Profil } from '../data/types';
import { textes } from '../i18n/textes';
import { Icone } from '../mise-en-page/icone';
import { Schema } from './schema';
import { hebergement, Langue, reseau } from './schemas';

type Vue = 'reseau' | 'hebergement';

@Component({
  selector: 'app-hero',
  imports: [NgOptimizedImage, Icone, RouterLink, Schema],
  template: `
    <div class="mx-auto grid max-w-6xl items-center gap-12 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1fr_27rem] lg:gap-16 lg:py-24">
      <div>
        <div class="flex items-center gap-4">
          <img [ngSrc]="profil().photo.src" [width]="profil().photo.largeur" [height]="profil().photo.hauteur"
            [alt]="profil().photo.alt" priority class="size-20 rounded-full border border-trait bg-surface object-cover sm:size-28" />
          <p class="inline-flex items-center gap-1.5 text-sm text-discret">
            <app-icone nom="lieu" [taille]="15" />{{ profil().ville }}
          </p>
        </div>
        <h1 class="mt-7 text-[2.5rem] font-semibold leading-[1.05] sm:text-6xl">{{ profil().nom }}</h1>
        <p class="mt-4 text-xl font-medium text-accent sm:text-2xl">{{ profil().titre }}</p>
        <p class="mt-5 max-w-xl text-[1.05rem] text-discret">{{ profil().accroche }}</p>

        <ul class="mt-8 flex flex-wrap gap-3">
          <li>
            <a [href]="profil().cv" download class="bouton bouton-primaire">
              <app-icone nom="telecharger" [taille]="18" />{{ t().hero.telechargerCv }}{{ profil().cvLangue === t().lang ? '' : t().cvAutreLangue }}<span class="sr-only">{{ t().pdf }}</span></a>
          </li>
          <li>
            <a [href]="'mailto:' + profil().email" class="bouton bouton-secondaire"><app-icone nom="courriel" [taille]="18" />{{ t().hero.contacter }}</a>
          </li>
          <li>
            <a [href]="profil().linkedin" target="_blank" rel="me noopener" class="bouton bouton-secondaire">
              LinkedIn<app-icone nom="lienExterne" [taille]="16" /><span class="sr-only">{{ t().nouvelOnglet }}</span></a>
          </li>
        </ul>

        <!-- CV en ligne : les deux versions (mêmes données, présentées pour les réseaux ou pour le DevOps). -->
        <p class="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span class="text-discret">{{ t().hero.cvEnLigne }}</span>
          <a [routerLink]="t().chemins.cv" class="font-medium text-accent underline-offset-4 hover:underline">{{ t().cv.orientations.reseau.libelle }}</a>
          <a [routerLink]="t().chemins.cvDevops" class="font-medium text-accent underline-offset-4 hover:underline">{{ t().cv.orientations.devops.libelle }}</a>
        </p>
      </div>

      <div class="carte p-4 sm:p-5">
        <h2 class="sr-only">{{ t().hero.schemas }}</h2>
        <div class="grid grid-cols-2 gap-1 rounded-[0.625rem] bg-fond p-1 text-sm font-medium" role="group" [attr.aria-label]="t().hero.schemas">
          @for (v of vues; track v) {
            <button type="button" (click)="vue.set(v)" [attr.aria-pressed]="vue() === v"
              class="rounded-md px-3 py-2 text-discret transition-colors hover:text-encre aria-pressed:bg-surface aria-pressed:text-encre aria-pressed:shadow-sm">{{ t().hero.vues[v].nom }}</button>
          }
        </div>
        <app-schema class="mt-4 aspect-[360/322]" [diagramme]="diagramme()" />
        <p class="mt-4 border-t border-trait pt-3 text-sm text-discret" aria-live="polite">{{ t().hero.vues[vue()].legende }}</p>
      </div>
    </div>
  `,
})
export class Hero {
  readonly profil = input.required<Profil>();
  protected readonly t = textes();
  protected readonly vues: Vue[] = ['reseau', 'hebergement'];
  protected readonly vue = signal<Vue>('reseau');
  protected readonly diagramme = computed(() => (this.vue() === 'reseau' ? reseau : hebergement)(this.t().lang as Langue));
}
