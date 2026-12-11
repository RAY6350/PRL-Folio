import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PROFIL } from '../api/contenu';
import { textes } from '../i18n/textes';

const SECTIONS = ['domaines', 'projets', 'parcours', 'contact'] as const;

@Component({
  selector: 'app-pied',
  imports: [RouterLink],
  host: { class: 'print:hidden' },
  template: `
    <footer class="border-t border-trait bg-surface">
      @if (ressource.hasValue()) {
        @let profil = ressource.value();
        <div class="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <p class="font-titre text-lg font-bold">{{ profil.nom }}</p>
            <p class="mt-1 text-sm text-discret">{{ profil.titre }}</p>
            <p class="text-sm text-discret">{{ profil.ville }}</p>
          </div>

          <nav [attr.aria-label]="t().pied.explorer">
            <p class="text-sm font-semibold">{{ t().pied.explorer }}</p>
            <ul class="mt-3 space-y-2 text-sm">
              @for (section of sections; track section) {
                <li><a [routerLink]="t().chemins.accueil" [fragment]="section" class="text-discret hover:text-accent">{{ t().entete.liens[section] }}</a></li>
              }
            </ul>
          </nav>

          <div>
            <p class="text-sm font-semibold">{{ t().pied.cvTitre }}</p>
            <ul class="mt-3 space-y-2 text-sm">
              <li><a [href]="profil.cv" download class="text-discret hover:text-accent">{{ t().pied.cvPdf }}{{ profil.cvLangue === t().lang ? '' : t().cvAutreLangue }}</a></li>
              <li><a [routerLink]="t().chemins.cv" class="text-discret hover:text-accent">{{ t().cv.orientations.reseau.libelle }} · {{ t().pied.cvEnLigne.toLowerCase() }}</a></li>
              <li><a [routerLink]="t().chemins.cvDevops" class="text-discret hover:text-accent">{{ t().cv.orientations.devops.libelle }} · {{ t().pied.cvEnLigne.toLowerCase() }}</a></li>
            </ul>
          </div>

          <div>
            <p class="text-sm font-semibold">{{ t().pied.contact }}</p>
            <ul class="mt-3 space-y-2 text-sm">
              <li><a [href]="'mailto:' + profil.email" class="break-all text-discret hover:text-accent">{{ profil.email }}</a></li>
              <li><a [href]="profil.linkedin" rel="me noopener" target="_blank" class="text-discret hover:text-accent">LinkedIn<span class="sr-only">{{ t().nouvelOnglet }}</span></a></li>
            </ul>
          </div>
        </div>
        <div class="border-t border-trait px-4 py-4 text-center text-xs text-discret">
          <p>
            © {{ annee }} {{ profil.nom }}<span aria-hidden="true"> · </span><br class="sm:hidden" />{{ t().pied.mesure }}
            <span aria-hidden="true"> · </span><a routerLink="/admin" class="hover:text-accent">{{ t().pied.administration }}</a>
          </p>
        </div>
      }
    </footer>
  `,
})
export class Pied {
  protected readonly ressource = inject(PROFIL);
  protected readonly annee = new Date().getFullYear();
  protected readonly t = textes();
  protected readonly sections = SECTIONS;
}
