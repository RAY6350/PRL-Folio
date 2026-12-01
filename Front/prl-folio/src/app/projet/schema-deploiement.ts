import { Component, computed, input } from '@angular/core';
import { textes } from '../i18n/textes';

// Le SVG ne coupe pas le texte : on coupe nous-mêmes, mot par mot, pour rester lisible à 375 px.
const CARACTERES_PAR_LIGNE = 30;
const INTERLIGNE = 18;
const ECART = 28;

function couper(texte: string): string[] {
  const lignes: string[] = [];
  for (const mot of texte.split(' ')) {
    const suite = lignes.length ? `${lignes[lignes.length - 1]} ${mot}` : '';
    if (suite && suite.length <= CARACTERES_PAR_LIGNE) lignes[lignes.length - 1] = suite;
    else lignes.push(mot);
  }
  return lignes;
}

// Schéma vertical boîtes et flèches : chaque étape transmet à la suivante ; la note (pointillés) est à part.
@Component({
  selector: 'app-schema-deploiement',
  template: `
    <svg
      [attr.viewBox]="'0 0 320 ' + schema().hauteur"
      role="img"
      aria-labelledby="schema-deploiement"
      class="mx-auto mt-4 w-full max-w-sm text-[14px]"
      xmlns="http://www.w3.org/2000/svg"
    >
      <title id="schema-deploiement">{{ schema().titre }}</title>
      <defs>
        <marker id="fleche-deploiement" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0L10 5L0 10z" class="fill-accent" />
        </marker>
      </defs>
      @for (boite of schema().boites; track $index) {
        @if (!$first) {
          @if (boite.note) {
            <path [attr.d]="'M160 ' + (boite.y - ECART) + 'V' + boite.y" class="stroke-trait" stroke-width="1.5" stroke-dasharray="4 4" />
          } @else {
            <path
              [attr.d]="'M160 ' + (boite.y - ECART) + 'V' + (boite.y - 2)"
              class="stroke-accent"
              stroke-width="2"
              marker-end="url(#fleche-deploiement)"
            />
          }
        }
        <rect
          x="20"
          [attr.y]="boite.y"
          width="280"
          [attr.height]="boite.hauteur"
          rx="4"
          class="fill-surface stroke-trait"
          stroke-width="1.5"
          [attr.stroke-dasharray]="boite.note ? '5 4' : null"
        />
        <text text-anchor="middle" [attr.class]="boite.note ? 'fill-discret' : 'fill-encre'" [attr.font-size]="boite.note ? 12 : null">
          @for (ligne of boite.lignes; track $index) {
            <tspan x="160" [attr.y]="boite.y + 22 + $index * INTERLIGNE">{{ ligne }}</tspan>
          }
        </text>
      }
    </svg>
  `,
})
export class SchemaDeploiement {
  readonly etapes = input.required<string[]>();
  readonly note = input<string>();

  protected readonly ECART = ECART;
  private readonly t = textes();
  protected readonly INTERLIGNE = INTERLIGNE;

  protected readonly schema = computed(() => {
    const textes = [...this.etapes().map((texte) => ({ texte, note: false }))];
    const note = this.note();
    if (note) textes.push({ texte: note, note: true });

    let y = 8;
    const boites = textes.map(({ texte, note }) => {
      const lignes = couper(texte);
      const boite = { y, hauteur: lignes.length * INTERLIGNE + 14, lignes, note };
      y += boite.hauteur + ECART;
      return boite;
    });
    const titre = this.t().projet.schema(this.etapes(), note);
    return { boites, hauteur: y - ECART + 8, titre };
  });
}
