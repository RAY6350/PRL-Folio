import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PROFIL } from '../api/contenu';

@Component({
  selector: 'app-pied',
  imports: [RouterLink],
  template: `
    <footer class="border-t border-trait">
      @if (ressource.hasValue()) {
        @let profil = ressource.value();
        <div class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-8 gap-y-2 px-4 py-6 text-sm text-discret sm:px-6">
          <p>© {{ annee }} {{ profil.nom }}, {{ profil.ville }}</p>
          <ul class="flex flex-wrap gap-x-5 gap-y-1">
            <li><a [href]="'mailto:' + profil.email" class="text-accent underline underline-offset-4">{{ profil.email }}</a></li>
            <li><a [href]="profil.linkedin" rel="me noopener" target="_blank" class="text-accent underline underline-offset-4">LinkedIn<span class="sr-only"> (nouvel onglet)</span></a></li>
            <li><a routerLink="/admin" class="text-accent underline underline-offset-4">Administration</a></li>
          </ul>
        </div>
      }
    </footer>
  `,
})
export class Pied {
  protected readonly ressource = inject(PROFIL);
  protected readonly annee = new Date().getFullYear();
}
