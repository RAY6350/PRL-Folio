import { Component, computed, input } from '@angular/core';
import { EtapeParcours } from '../data/types';

const GROUPES: { categorie: EtapeParcours['categorie']; titre: string }[] = [
  { categorie: 'experience', titre: 'Expériences' },
  { categorie: 'formation', titre: 'Formations' },
  { categorie: 'formation-complementaire', titre: 'Formations complémentaires' },
];

@Component({
  selector: 'app-parcours',
  template: `
    <section id="parcours" tabindex="-1" aria-labelledby="titre-parcours" class="border-t border-trait outline-none">
      <div class="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
        <h2 id="titre-parcours" class="text-[1.563rem] font-semibold tracking-tight">Parcours</h2>
        @for (groupe of groupes(); track groupe.categorie) {
          <h3 class="mt-8 text-lg font-semibold">{{ groupe.titre }}</h3>
          <ol class="mt-4 space-y-6 border-l-2 border-trait">
            @for (etape of groupe.etapes; track etape.titre) {
              <li class="relative pl-6 before:absolute before:-left-[7px] before:top-2 before:size-3 before:rounded-full before:border-2 before:border-accent before:bg-fond">
                <h4 class="font-semibold">{{ etape.titre }}</h4>
                <p class="text-sm text-discret">{{ etape.organisation }}, {{ etape.lieu }} · {{ etape.periode }}</p>
                @if (etape.points.length) {
                  <ul class="mt-2 list-disc space-y-1 pl-5">
                    @for (point of etape.points; track point) {
                      <li>{{ point }}</li>
                    }
                  </ul>
                }
              </li>
            }
          </ol>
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
