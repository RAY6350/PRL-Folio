import { Component, computed, input } from '@angular/core';
import { EtapeParcours } from '../data/types';
import { textes } from '../i18n/textes';

const GROUPES: EtapeParcours['categorie'][] = ['experience', 'formation', 'formation-complementaire'];

/** Parcours : intitulés, dates et missions repris tels quels ; seule la présentation change. */
@Component({
  selector: 'app-parcours',
  template: `
    <section id="parcours" tabindex="-1" aria-labelledby="titre-parcours" class="border-t border-trait outline-none">
      <div class="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <h2 id="titre-parcours" class="text-3xl font-bold sm:text-4xl">{{ t().parcours.titre }}</h2>

        @for (groupe of groupes(); track groupe.categorie) {
          <h3 class="mt-10 text-xl font-semibold">{{ groupe.titre }}</h3>
          @if (groupe.categorie === 'experience') {
            <!-- Liste sobre, comme un CV : date à gauche sur grand écran, au-dessus du poste sur mobile. -->
            <ol class="mt-4 divide-y divide-trait border-y border-trait">
              @for (etape of groupe.etapes; track etape.titre + etape.organisation) {
                <li class="grid gap-1 py-6 md:grid-cols-[11rem_1fr] md:gap-8">
                  <p class="text-sm text-discret md:pt-1">{{ etape.periode }}</p>
                  <div>
                    <h4 class="text-lg font-semibold">{{ etape.titre }}</h4>
                    <p class="mt-0.5 text-sm"><span class="font-medium">{{ etape.organisation }}</span><span class="text-discret"> · {{ etape.lieu }}</span></p>
                    @if (etape.points.length) {
                      <ul class="mt-3 max-w-prose list-disc space-y-1.5 pl-5 text-[0.95rem] marker:text-discret">
                        @for (point of etape.points; track point) { <li>{{ point }}</li> }
                      </ul>
                    }
                  </div>
                </li>
              }
            </ol>
          } @else {
            <ol class="mt-5 grid gap-4 sm:grid-cols-2">
              @for (etape of groupe.etapes; track etape.titre + etape.organisation) {
                <li class="carte p-5">
                  <p class="text-sm text-discret">{{ etape.periode }}</p>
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
  protected readonly t = textes();
  protected readonly groupes = computed(() =>
    GROUPES.map((categorie) => ({
      categorie,
      titre: this.t().parcours.groupes[categorie],
      etapes: this.etapes().filter((e) => e.categorie === categorie),
    })),
  );
}
