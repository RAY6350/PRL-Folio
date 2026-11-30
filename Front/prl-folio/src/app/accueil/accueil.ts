import { Component, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { PROJETS } from '../data/projets';
import { CarteProjet } from './carte-projet';
import { CeSite } from './ce-site';
import { Contact } from './contact';
import { Domaines } from './domaines';
import { Hero } from './hero';
import { Parcours } from './parcours';

// Même texte que la balise de src/index.html : remis en arrivant sur l'accueil, après une page projet.
export const DESCRIPTION_ACCUEIL =
  'Administrateur Systèmes et Réseaux orienté DevOps : réseau FAI (cœur MikroTik, liaisons radio Ubiquiti), '
  + 'Linux, Windows Server, Docker et sites en production.';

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
          <!-- Intertitre h3 visible, cartes en h4 : même hiérarchie que le Parcours. -->
          <h3 class="mt-8 text-lg font-semibold">{{ groupe.libelle }}</h3>
          <ul class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
  constructor() {
    inject(Meta).updateTag({ name: 'description', content: DESCRIPTION_ACCUEIL });
  }

  // Production d'abord, puis les labs.
  protected readonly groupes = [
    { libelle: 'En production', projets: PROJETS.filter((p) => p.type === 'production') },
    { libelle: 'Labs', projets: PROJETS.filter((p) => p.type === 'lab') },
  ];
}
