import { Component, computed, input } from '@angular/core';

export interface Noeud { id: string; x: number; y: number; l: number; nom: string; details?: string[]; pointille?: boolean; }
export interface Lien { de: string; a: string; pointille?: boolean; }
export interface Diagramme { largeur: number; hauteur: number; titre: string; noeuds: Noeud[]; liens: Lien[]; }

export const hauteur = (n: Noeud) => 36 + 17 * (n.details?.length ?? 0);
const centre = (n: Noeud) => ({ x: n.x + n.l / 2, y: n.y + hauteur(n) / 2 });

/** Chemin en équerre d'un centre à l'autre, coudé à mi-hauteur. Les boîtes, opaques, couvrent les bouts. */
export function trace(de: Noeud, a: Noeud): string {
  const d = centre(de);
  const f = centre(a);
  return `M${d.x} ${d.y}V${(d.y + f.y) / 2}H${f.x}V${f.y}`;
}

/** Schéma technique (topologie, architecture, lab) : des boîtes et des liaisons, sans bibliothèque. */
@Component({
  selector: 'app-schema',
  host: { class: 'block' },
  template: `
    @let d = diagramme();
    <svg [attr.viewBox]="'0 0 ' + d.largeur + ' ' + d.hauteur" role="img" [attr.aria-label]="description()"
      class="mx-auto h-full w-full" xmlns="http://www.w3.org/2000/svg">
      <g fill="none">
        @for (lien of liens(); track $index) {
          <path [attr.d]="lien.d" stroke-width="1.5" [attr.class]="lien.pointille ? 'stroke-discret' : 'stroke-accent flux'"
            [attr.stroke-dasharray]="lien.pointille ? '3 4' : null" />
        }
      </g>
      @for (n of d.noeuds; track n.id) {
        <g>
          <rect [attr.x]="n.x" [attr.y]="n.y" [attr.width]="n.l" [attr.height]="h(n)" rx="8" class="fill-relief stroke-trait"
            stroke-width="1.5" [attr.stroke-dasharray]="n.pointille ? '4 4' : null" />
          <text text-anchor="middle" class="fill-encre" font-size="13.5" font-weight="600" [attr.x]="n.x + n.l / 2" [attr.y]="n.y + 23">{{ n.nom }}</text>
          @for (detail of n.details ?? []; track detail) {
            <text text-anchor="middle" class="fill-discret" font-size="11.5" [attr.x]="n.x + n.l / 2" [attr.y]="n.y + 40 + $index * 17">{{ detail }}</text>
          }
        </g>
      }
    </svg>
  `,
})
export class Schema {
  readonly diagramme = input.required<Diagramme>();
  protected readonly h = hauteur;
  protected readonly liens = computed(() => {
    const { noeuds, liens } = this.diagramme();
    const par = new Map(noeuds.map((n) => [n.id, n]));
    return liens.map((l) => ({ d: trace(par.get(l.de)!, par.get(l.a)!), pointille: l.pointille }));
  });
  /** Lu par les lecteurs d'écran : le titre puis le contenu de chaque boîte. */
  protected readonly description = computed(() => {
    const { titre, noeuds } = this.diagramme();
    return `${titre} : ${noeuds.map((n) => [n.nom, ...(n.details ?? [])].join(', ')).join(' ; ')}.`;
  });
}
