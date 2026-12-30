import { Component, computed, input } from '@angular/core';
import { EtapeParcours } from '../data/types';
import { textes } from '../i18n/textes';
import { Section } from '../mise-en-page/section';

/** Expérience professionnelle : intitulés, dates et missions repris tels quels. */
@Component({
  selector: 'app-parcours',
  imports: [Section],
  template: `
    <app-section ancre="parcours" [titre]="t().parcours.titre">
      <ol class="mt-10 border-l border-trait">
        @for (etape of experiences(); track etape.titre + etape.organisation; let premiere = $first) {
          <li class="relative grid gap-2 pb-12 pl-6 last:pb-0 md:grid-cols-[12rem_1fr] md:gap-8 md:pl-10">
            <span aria-hidden="true" class="absolute -left-[5px] top-2 size-[9px] rounded-full ring-4 ring-fond"
              [class]="premiere ? 'bg-accent' : 'bg-discret'"></span>
            <p class="text-sm text-discret md:pt-1">{{ etape.periode }}</p>
            <div>
              <h3 class="text-xl font-semibold">{{ etape.titre }}</h3>
              <p class="mt-1 text-sm"><span class="font-medium text-accent">{{ etape.organisation }}</span><span class="text-discret">, {{ etape.lieu }}</span></p>
              @if (etape.points.length) {
                <ul class="mt-4 max-w-prose list-disc space-y-1.5 pl-5 text-[0.95rem] marker:text-discret">
                  @for (point of etape.points; track point) { <li>{{ point }}</li> }
                </ul>
              }
            </div>
          </li>
        }
      </ol>
    </app-section>
  `,
})
export class Parcours {
  readonly etapes = input.required<EtapeParcours[]>();
  protected readonly t = textes();
  protected readonly experiences = computed(() => this.etapes().filter((e) => e.categorie === 'experience'));
}

/** Diplômes et formations. Une formation de préparation n'est jamais présentée comme une certification obtenue. */
@Component({
  selector: 'app-formation',
  imports: [Section],
  template: `
    <app-section ancre="formation" [titre]="t().formation.titre" [intro]="t().formation.intro">
      <div class="mt-10 grid gap-10 lg:grid-cols-2">
        @for (groupe of groupes(); track groupe.categorie) {
          <div>
            <h3 class="text-xl font-semibold">{{ t().parcours.groupes[groupe.categorie] }}</h3>
            <ol class="mt-4 divide-y divide-trait border-y border-trait">
              @for (etape of groupe.etapes; track etape.titre + etape.organisation) {
                <li class="py-4">
                  <h4 class="font-semibold">{{ etape.titre }}</h4>
                  <p class="mt-1 text-sm text-discret">{{ etape.organisation }}, {{ etape.lieu }}</p>
                  <p class="text-sm text-discret">{{ etape.periode }}</p>
                  @if (etape.points.length) {
                    <ul class="mt-2 space-y-1 text-sm">
                      @for (point of etape.points; track point) { <li>{{ point }}</li> }
                    </ul>
                  }
                </li>
              }
            </ol>
          </div>
        }
      </div>
    </app-section>
  `,
})
export class Formation {
  readonly etapes = input.required<EtapeParcours[]>();
  protected readonly t = textes();
  protected readonly groupes = computed(() =>
    (['formation', 'formation-complementaire'] as const).map((categorie) => ({
      categorie,
      etapes: this.etapes().filter((e) => e.categorie === categorie),
    })),
  );
}
