import { NgOptimizedImage } from '@angular/common';
import { Component, input } from '@angular/core';
import { Profil } from '../data/types';

@Component({
  selector: 'app-hero',
  imports: [NgOptimizedImage],
  template: `
    <div class="mx-auto flex max-w-5xl flex-col-reverse gap-8 px-4 py-12 sm:flex-row sm:items-center sm:px-6 sm:py-16">
      <div class="flex-1">
        <h1 class="text-[1.953rem] font-semibold leading-tight tracking-tight sm:text-[2.441rem]">{{ profil().nom }}</h1>
        <p class="mt-2 text-xl text-accent">{{ profil().titre }}</p>
        <p class="mt-4 max-w-prose text-discret">{{ profil().accroche }}</p>
        <ul class="mt-6 flex flex-wrap gap-3">
          <li>
            <a [href]="profil().cv" download class="inline-block rounded border border-accent bg-accent px-4 py-2.5 font-medium text-sur-accent"
              >Télécharger le CV<span class="sr-only"> au format PDF</span></a
            >
          </li>
          <li>
            <a [href]="'mailto:' + profil().email" class="inline-block rounded border border-accent px-4 py-2.5 font-medium text-accent">M'écrire</a>
          </li>
          <li>
            <a [href]="profil().linkedin" target="_blank" rel="me noopener" class="inline-block rounded border border-accent px-4 py-2.5 font-medium text-accent"
              >LinkedIn<span class="sr-only"> (nouvel onglet)</span></a
            >
          </li>
        </ul>
      </div>
      <img
        [ngSrc]="profil().photo.src"
        [width]="profil().photo.largeur"
        [height]="profil().photo.hauteur"
        [alt]="profil().photo.alt"
        priority
        class="size-40 rounded border border-trait object-cover sm:size-48"
      />
    </div>
  `,
})
export class Hero {
  readonly profil = input.required<Profil>();
}
