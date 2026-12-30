import { Component, computed, input } from '@angular/core';
import { EtapeParcours, Profil } from '../data/types';
import { textes } from '../i18n/textes';
import { Section } from '../mise-en-page/section';

/** « À propos » : la façon de travailler, et les repères lus dans le profil et le parcours. */
@Component({
  selector: 'app-a-propos',
  imports: [Section],
  template: `
    <app-section ancre="a-propos" [titre]="t().aPropos.titre">
      <div class="mt-8 grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-16">
        <div class="max-w-prose space-y-4 text-[1.1rem]">
          @for (p of t().aPropos.paragraphes; track p) { <p>{{ p }}</p> }
        </div>
        <dl class="divide-y divide-trait self-start border-y border-trait">
          @for (r of reperes(); track r.libelle) {
            <div class="grid gap-1 py-4 sm:grid-cols-[9rem_1fr] sm:gap-4">
              <dt class="text-sm text-discret">{{ r.libelle }}</dt>
              <dd class="font-medium">{{ r.valeur }}</dd>
            </div>
          }
        </dl>
      </div>
    </app-section>
  `,
})
export class APropos {
  readonly profil = input.required<Profil>();
  readonly etapes = input.required<EtapeParcours[]>();
  protected readonly t = textes();

  protected readonly reperes = computed(() => {
    const t = this.t();
    const premiere = (categorie: EtapeParcours['categorie']) => this.etapes().find((e) => e.categorie === categorie);
    const poste = premiere('experience');
    return [
      { libelle: t.aPropos.poste, valeur: poste && `${poste.titre}, ${poste.organisation}` },
      { libelle: t.aPropos.diplome, valeur: premiere('formation')?.titre },
      { libelle: t.aPropos.lieu, valeur: this.profil().ville },
      { libelle: t.cv.langues, valeur: t.cv.languesListe.map((l) => `${l.nom} (${l.niveau})`).join(', ') },
    ].filter((r) => r.valeur);
  });
}
