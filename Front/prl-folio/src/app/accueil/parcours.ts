import { Component, computed, input } from '@angular/core';
import { EtapeParcours } from '../data/types';

const GROUPES: { categorie: EtapeParcours['categorie']; titre: string }[] = [
  { categorie: 'experience', titre: 'Expériences' },
  { categorie: 'formation', titre: 'Formations' },
  { categorie: 'formation-complementaire', titre: 'Formations complémentaires' },
];

/** Parcours : intitulés, dates et missions repris tels quels ; seule la présentation change. */
@Component({
  selector: 'app-parcours',
  template: `
    <section id="parcours" tabindex="-1" aria-labelledby="titre-parcours" class="border-t border-trait outline-none">
      <div class="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <p class="surtitre">03 — Parcours</p>
        <h2 id="titre-parcours" class="mt-2 text-3xl font-bold sm:text-4xl">Parcours professionnel</h2>

        @for (groupe of groupes(); track groupe.categorie) {
          <h3 class="mt-10 text-xl font-semibold">{{ groupe.titre }}</h3>
          @if (groupe.categorie === 'experience') {
            <!-- Frise : date à gauche sur grand écran, au-dessus du poste sur mobile. -->
            <ol class="relative mt-6 space-y-6 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-0.5 before:bg-trait md:before:left-[11.5rem]">
              @for (etape of groupe.etapes; track etape.titre + etape.organisation) {
                <li class="apparition relative grid gap-2 pl-8 md:grid-cols-[10.5rem_1fr] md:gap-10 md:pl-0">
                  <span aria-hidden="true" class="absolute left-0 top-1.5 size-4 rounded-full border-[3px] border-accent bg-surface md:left-[11rem]"></span>
                  <p class="font-mono text-sm font-medium text-accent md:pt-1 md:text-right">{{ etape.periode }}</p>
                  <div class="carte p-5 md:ml-6">
                    <h4 class="text-lg font-semibold">{{ etape.titre }}</h4>
                    <p class="mt-0.5 text-sm"><span class="font-medium">{{ etape.organisation }}</span><span class="text-discret"> · {{ etape.lieu }}</span></p>
                    @if (etape.points.length) {
                      <ul class="mt-3 space-y-1.5 text-[0.95rem]">
                        @for (point of etape.points; track point) {
                          <li class="relative pl-4 before:absolute before:left-0 before:top-[0.7em] before:size-1.5 before:rounded-full before:bg-cyan">{{ point }}</li>
                        }
                      </ul>
                    }
                  </div>
                </li>
              }
            </ol>
          } @else {
            <ol class="mt-5 grid gap-4 sm:grid-cols-2">
              @for (etape of groupe.etapes; track etape.titre + etape.organisation) {
                <li class="carte apparition p-5">
                  <p class="font-mono text-xs font-medium text-accent">{{ etape.periode }}</p>
                  <h4 class="mt-1 font-semibold">{{ etape.titre }}</h4>
                  <p class="mt-0.5 text-sm text-discret">{{ etape.organisation }} · {{ etape.lieu }}</p>
                  @if (etape.points.length) {
                    <ul class="mt-2 space-y-1 text-sm">
                      @for (point of etape.points; track point) { <li>{{ point }}</li> }
                    </ul>
                  }
                </li>
              }
            </ol>
          }
        }
      </div>
    </section>
  `,
})
export class Parcours {
  readonly etapes = input.required<EtapeParcours[]>();
  protected readonly groupes = computed(() =>
    GROUPES.map((g) => ({ ...g, etapes: this.etapes().filter((e) => e.categorie === g.categorie) })),
  );
}
