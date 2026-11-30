import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Domaine, Projet } from '../data/types';

@Component({
  selector: 'app-domaines',
  imports: [RouterLink],
  template: `
    <section id="domaines" tabindex="-1" aria-labelledby="titre-domaines" class="border-t border-trait outline-none">
      <div class="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
        <h2 id="titre-domaines" class="text-[1.563rem] font-semibold tracking-tight">Domaines</h2>
        <ul class="mt-6 grid gap-4 md:grid-cols-3">
          @for (domaine of avecPreuves(); track domaine.id) {
            <li class="flex flex-col rounded border border-trait bg-surface p-5">
              <h3 class="text-lg font-semibold">{{ domaine.titre }}</h3>
              <p class="mt-2 text-discret">{{ domaine.resume }}</p>
              <ul class="mt-4 list-disc space-y-1 pl-5 text-sm">
                @for (competence of domaine.competences; track competence) {
                  <li>{{ competence }}</li>
                }
              </ul>
              <ul class="mt-auto space-y-1 pt-4 text-sm">
                @for (projet of domaine.preuves; track projet.slug) {
                  <li>
                    <a [routerLink]="['/projets', projet.slug]" class="text-accent underline underline-offset-4"
                      >Voir la preuve : {{ projet.nom }}</a
                    >
                  </li>
                }
              </ul>
            </li>
          }
        </ul>
      </div>
    </section>
  `,
})
export class Domaines {
  readonly domaines = input.required<Domaine[]>();
  readonly projets = input.required<Projet[]>();

  // Preuves = slugs : on garde les projets publiés, dans l'ordre donné.
  protected readonly avecPreuves = computed(() =>
    this.domaines().map((d) => ({ ...d, preuves: d.preuves.flatMap((s) => this.projets().find((p) => p.slug === s) ?? []) })),
  );
}
