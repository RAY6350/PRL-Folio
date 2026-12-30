import { Component, computed, input, signal } from '@angular/core';
import { Projet } from '../data/types';
import { textes } from '../i18n/textes';
import { Section } from '../mise-en-page/section';
import { CarteProjet } from './carte-projet';

/** Filtres proposés, seulement s'ils figurent dans la pile d'au moins un projet. */
const TECHNOS = ['Docker Compose', 'GitHub Actions', 'Python'];

@Component({
  selector: 'app-projets',
  imports: [Section, CarteProjet],
  template: `
    <app-section ancre="projets" [titre]="t().projets.titre" [intro]="t().projets.intro">
      <div class="mt-8 flex flex-wrap gap-2" role="group" [attr.aria-label]="t().projets.filtrer">
        @for (f of filtres(); track f) {
          <button type="button" (click)="filtre.set(f)" [attr.aria-pressed]="filtre() === f"
            class="rounded-full border border-trait bg-surface px-4 py-1.5 text-sm font-medium text-discret transition-colors hover:text-encre aria-pressed:border-primaire aria-pressed:bg-primaire aria-pressed:text-sur-primaire"
            >{{ f || t().projets.tous }}</button>
        }
      </div>
      <p class="sr-only" aria-live="polite">{{ t().projets.nombre(visibles().length) }}</p>
      <ul class="mt-6 grid gap-6 md:grid-cols-2">
        @for (projet of visibles(); track projet.slug) {
          <li><app-carte-projet [projet]="projet" /></li>
        }
      </ul>
    </app-section>
  `,
})
export class Projets {
  /** Projets en production (les labs ont leur propre section). */
  readonly projets = input.required<Projet[]>();
  protected readonly t = textes();
  /** « » = tous. */
  protected readonly filtre = signal('');
  protected readonly filtres = computed(() => ['', ...TECHNOS.filter((t) => this.projets().some((p) => p.stack.includes(t)))]);
  protected readonly visibles = computed(() => {
    const f = this.filtre();
    return f ? this.projets().filter((p) => p.stack.includes(f)) : this.projets();
  });
}
