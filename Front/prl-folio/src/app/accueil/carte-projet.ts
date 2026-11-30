import { NgOptimizedImage } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Projet } from '../data/types';

@Component({
  selector: 'app-carte-projet',
  imports: [NgOptimizedImage, RouterLink],
  host: { class: 'block h-full' },
  template: `
    <article class="flex h-full flex-col overflow-hidden rounded border border-trait bg-surface">
      @if (projet().captures[0]; as capture) {
        <img
          [ngSrc]="capture.src"
          [width]="capture.largeur"
          [height]="capture.hauteur"
          [alt]="capture.alt"
          class="aspect-[16/10] w-full border-b border-trait object-cover object-top"
        />
      }
      <div class="flex flex-1 flex-col p-5">
        <p class="text-sm text-discret">{{ projet().type === 'lab' ? 'Lab' : 'Application web' }}</p>
        <h3 class="text-lg font-semibold">
          <a [routerLink]="['/projets', projet().slug]" class="underline-offset-4 hover:text-accent hover:underline">{{ projet().nom }}</a>
        </h3>
        <p class="mt-2 text-discret">{{ projet().resume }}</p>
        <ul class="mt-4 flex flex-wrap gap-1.5 text-sm" aria-label="Technologies">
          @for (techno of projet().stack; track techno) {
            <li class="rounded border border-trait px-2 py-0.5">{{ techno }}</li>
          }
        </ul>
        @if (projet().lien; as lien) {
          <p class="mt-auto pt-4">
            <a [href]="lien" target="_blank" rel="noopener" class="text-accent underline underline-offset-4"
              >Voir le site<span class="sr-only"> {{ projet().nom }} (nouvel onglet)</span></a
            >
          </p>
        }
      </div>
    </article>
  `,
})
export class CarteProjet {
  readonly projet = input.required<Projet>();
}
