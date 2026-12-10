import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PROFIL } from '../api/contenu';
import { textes } from '../i18n/textes';

@Component({
  selector: 'app-pied',
  imports: [RouterLink],
  host: { class: 'print:hidden' },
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
            <li><a [href]="profil.linkedin" rel="me noopener" target="_blank" class="text-discret hover:text-accent">LinkedIn<span class="sr-only">{{ t().nouvelOnglet }}</span></a></li>
            <li><a [href]="profil.cv" download class="text-discret hover:text-accent">CV<span class="sr-only">{{ t().pdf }}{{ profil.cvLangue === t().lang ? '' : t().cvAutreLangue }}</span></a></li>
            <li><a [routerLink]="t().chemins.cv" class="text-discret hover:text-accent">{{ t().pied.cvEnLigne }}</a></li>
            <li><a routerLink="/admin" class="text-discret hover:text-accent">{{ t().pied.administration }}</a></li>
          </ul>
        </div>
        <p class="border-t border-trait px-4 py-4 text-center text-xs text-discret">
          © {{ annee }} {{ profil.nom }}<span aria-hidden="true"> · </span><br class="sm:hidden" />{{ t().pied.mesure }}
        </p>
      }
    </footer>
  `,
})
export class Pied {
  protected readonly ressource = inject(PROFIL);
  protected readonly annee = new Date().getFullYear();
  protected readonly t = textes();
}
