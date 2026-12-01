import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PROFIL } from '../api/contenu';

@Component({
  selector: 'app-pied',
  imports: [RouterLink],
  template: `
    <footer class="border-t border-trait bg-surface">
      @if (ressource.hasValue()) {
        @let profil = ressource.value();
        <div class="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p class="font-titre font-bold">{{ profil.nom }}</p>
            <p class="text-sm text-discret">{{ profil.titre }} · {{ profil.ville }}</p>
          </div>
          <ul class="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
            <li><a [href]="'mailto:' + profil.email" class="text-discret hover:text-accent">{{ profil.email }}</a></li>
            <li><a [href]="profil.linkedin" rel="me noopener" target="_blank" class="text-discret hover:text-accent">LinkedIn<span class="sr-only"> (nouvel onglet)</span></a></li>
            <li><a [href]="profil.cv" download class="text-discret hover:text-accent">CV<span class="sr-only"> au format PDF</span></a></li>
            <li><a routerLink="/admin" class="text-discret hover:text-accent">Administration</a></li>
          </ul>
        </div>
        <p class="border-t border-trait py-4 text-center text-xs text-discret">© {{ annee }} {{ profil.nom }}</p>
      }
    </footer>
  `,
})
export class Pied {
  protected readonly ressource = inject(PROFIL);
  protected readonly annee = new Date().getFullYear();
}
