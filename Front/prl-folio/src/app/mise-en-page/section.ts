import { Component, input } from '@angular/core';

/** Section de l'accueil : ancre focalisable, titre, chapeau facultatif, puis le contenu. */
@Component({
  selector: 'app-section',
  template: `
    <section [id]="ancre()" tabindex="-1" [attr.aria-labelledby]="'titre-' + ancre()" class="border-t border-trait outline-none">
      <div class="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <h2 [id]="'titre-' + ancre()" class="text-3xl font-semibold sm:text-4xl">{{ titre() }}</h2>
        @if (intro()) { <p class="mt-3 max-w-2xl text-[1.05rem] text-discret">{{ intro() }}</p> }
        <ng-content />
      </div>
    </section>
  `,
})
export class Section {
  readonly ancre = input.required<string>();
  readonly titre = input.required<string>();
  readonly intro = input('');
}
