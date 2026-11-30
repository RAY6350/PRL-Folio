import { Component } from '@angular/core';
import { PROJETS } from '../data/projets';
import { CarteProjet } from './carte-projet';
import { CeSite } from './ce-site';
import { Contact } from './contact';
import { Domaines } from './domaines';
import { Hero } from './hero';
import { Parcours } from './parcours';

@Component({
  selector: 'app-accueil',
  imports: [Hero, Domaines, CarteProjet, Parcours, CeSite, Contact],
  template: `
    <app-hero />
    <app-domaines />
    <section id="projets" tabindex="-1" aria-labelledby="titre-projets" class="border-t border-trait outline-none">
      <div class="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
        <h2 id="titre-projets" class="text-[1.563rem] font-semibold tracking-tight">Projets</h2>
        @for (groupe of groupes; track groupe.libelle) {
          <ul [attr.aria-label]="groupe.libelle" class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            @for (projet of groupe.projets; track projet.slug) {
              <li><app-carte-projet [projet]="projet" /></li>
            }
          </ul>
        }
      </div>
    </section>
    <app-parcours />
    <app-ce-site />
    <app-contact />
  `,
})
export class Accueil {
  // Production d'abord, puis les labs.
  protected readonly groupes = [
    { libelle: 'Applications web', projets: PROJETS.filter((p) => p.type === 'production') },
    { libelle: 'Labs', projets: PROJETS.filter((p) => p.type === 'lab') },
  ];
}
