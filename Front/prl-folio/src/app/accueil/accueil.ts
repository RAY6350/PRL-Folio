import { Component, computed, effect, inject } from '@angular/core';
import { domainesResource, parcoursResource, PROFIL, projetsResource } from '../api/contenu';
import { Indisponible } from '../erreur/indisponible';
import { textes } from '../i18n/textes';
import { apercuDePartage, donneesStructurees, IMAGE_PARTAGE } from '../mise-en-page/apercu';
import { Section } from '../mise-en-page/section';
import { APropos } from './a-propos';
import { CarteProjet } from './carte-projet';
import { CeSite } from './ce-site';
import { Contact } from './contact';
import { Domaines } from './domaines';
import { Hero } from './hero';
import { Formation, Parcours } from './parcours';
import { Projets } from './projets';


@Component({
  selector: 'app-accueil',
  imports: [Hero, APropos, Domaines, Parcours, Projets, CeSite, Section, CarteProjet, Formation, Contact, Indisponible],
  template: `
    <!-- Pendant le chargement : rien (dans le navigateur, le cache de transfert fournit déjà les données). -->
    @if (contenu(); as contenu) {
      <app-hero [profil]="contenu.profil" />
      <app-a-propos [profil]="contenu.profil" [etapes]="contenu.parcours" />
      <app-domaines [domaines]="contenu.domaines" [projets]="contenu.projets" />
      <app-parcours [etapes]="contenu.parcours" />
      <app-projets [projets]="production()" />
      <app-ce-site />
      <app-section ancre="labs" [titre]="t().projets.labs" [intro]="t().projets.introLabs">
        <ul class="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          @for (projet of labs(); track projet.slug) {
            <li><app-carte-projet [projet]="projet" /></li>
          }
        </ul>
      </app-section>
      <app-formation [etapes]="contenu.parcours" />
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
  protected readonly t = textes();

  // L'accueil n'a de sens qu'avec tout son contenu : une seule réponse en erreur (ou 5 s dépassées) → Indisponible (503).
  protected readonly indisponible = computed(() =>
    [this.profil, this.domaines, this.projets, this.parcours].some((r) => r.error()),
  );
  protected readonly contenu = computed(() =>
    this.profil.hasValue() && this.domaines.hasValue() && this.projets.hasValue() && this.parcours.hasValue()
      ? { profil: this.profil.value(), domaines: this.domaines.value(), projets: this.projets.value(), parcours: this.parcours.value() }
      : undefined,
  );

  protected readonly production = computed(() => (this.contenu()?.projets ?? []).filter((p) => p.type === 'production'));
  protected readonly labs = computed(() => (this.contenu()?.projets ?? []).filter((p) => p.type === 'lab'));

  constructor() {
    const apercu = apercuDePartage();
    // Image de partage 1200×630 (format LinkedIn), composée à partir de la vraie photo : public/partage.jpg.
    // Titre et description : ceux de la route et de src/index.html, dans la langue de la page.
    apercu(this.t().titreAccueil, this.t().descriptionAccueil, IMAGE_PARTAGE);
    const personne = donneesStructurees();
    effect(() => {
      const contenu = this.contenu();
      if (contenu) personne(contenu.profil, contenu.domaines);
    });
  }
}
