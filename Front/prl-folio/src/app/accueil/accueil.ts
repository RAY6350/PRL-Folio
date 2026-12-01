import { Component, computed, effect, inject } from '@angular/core';
import { domainesResource, parcoursResource, PROFIL, projetsResource } from '../api/contenu';
import { Indisponible } from '../erreur/indisponible';
import { apercuDePartage } from '../mise-en-page/apercu';
import { CarteProjet } from './carte-projet';
import { CeSite } from './ce-site';
import { Contact } from './contact';
import { Domaines } from './domaines';
import { Hero } from './hero';
import { Parcours } from './parcours';

// Même titre que la route '' (app.routes.ts), pour l'aperçu de partage.
const TITRE_ACCUEIL = 'Pepe Raymond Lamah — Administrateur Systèmes et Réseaux';

// Même texte que la balise de src/index.html : remis en arrivant sur l'accueil, après une page projet.
export const DESCRIPTION_ACCUEIL =
  'Administrateur Systèmes et Réseaux orienté DevOps : réseau FAI (cœur MikroTik, liaisons radio Ubiquiti), '
  + 'Linux, Windows Server, Docker et sites en production.';

@Component({
  selector: 'app-accueil',
  imports: [Hero, Domaines, CarteProjet, Parcours, CeSite, Contact, Indisponible],
  template: `
    <!-- Pendant le chargement : rien (dans le navigateur, le cache de transfert fournit déjà les données). -->
    @if (contenu(); as contenu) {
      <app-hero [profil]="contenu.profil" />
      <app-domaines [domaines]="contenu.domaines" [projets]="contenu.projets" />
      <section id="projets" tabindex="-1" aria-labelledby="titre-projets" class="border-t border-trait outline-none">
        <div class="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <p class="surtitre">02 — Réalisations</p>
          <h2 id="titre-projets" class="mt-2 text-3xl font-bold sm:text-4xl">Projets et laboratoires</h2>
          @for (groupe of groupes(); track groupe.libelle) {
            <!-- Intertitre h3 visible, cartes en h4 : même hiérarchie que le Parcours. -->
            <div class="mt-10 flex items-baseline gap-3">
              <h3 class="text-xl font-semibold">{{ groupe.libelle }}</h3>
              <p class="text-sm text-discret">{{ groupe.aide }}</p>
            </div>
            <ul class="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              @for (projet of groupe.projets; track projet.slug) {
                <li><app-carte-projet [projet]="projet" /></li>
              }
            </ul>
          }
        </div>
      </section>
      <app-parcours [etapes]="contenu.parcours" />
      <app-ce-site />
      <app-contact [profil]="contenu.profil" />
    } @else if (indisponible()) {
      <app-indisponible />
    }
  `,
})
export class Accueil {
  private readonly profil = inject(PROFIL);
  private readonly domaines = domainesResource();
  private readonly projets = projetsResource();
  private readonly parcours = parcoursResource();

  // L'accueil n'a de sens qu'avec tout son contenu : une seule réponse en erreur (ou 5 s dépassées) → Indisponible (503).
  protected readonly indisponible = computed(() =>
    [this.profil, this.domaines, this.projets, this.parcours].some((r) => r.error()),
  );
  protected readonly contenu = computed(() =>
    this.profil.hasValue() && this.domaines.hasValue() && this.projets.hasValue() && this.parcours.hasValue()
      ? { profil: this.profil.value(), domaines: this.domaines.value(), projets: this.projets.value(), parcours: this.parcours.value() }
      : undefined,
  );

  // Production d'abord, puis les labs.
  protected readonly groupes = computed(() => {
    const projets = this.contenu()?.projets ?? [];
    return [
      { libelle: 'Projets professionnels', aide: 'Applications réelles, en ligne ou internes.', projets: projets.filter((p) => p.type === 'production') },
      { libelle: 'Laboratoires techniques', aide: 'Environnements de test montés pour pratiquer.', projets: projets.filter((p) => p.type === 'lab') },
    ];
  });

  constructor() {
    const apercu = apercuDePartage();
    effect(() => apercu(TITRE_ACCUEIL, DESCRIPTION_ACCUEIL, this.contenu()?.profil.photo));
  }
}
