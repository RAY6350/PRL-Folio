import { Component, computed, input } from '@angular/core';

// Icônes Lucide (https://lucide.dev, licence ISC — Copyright (c) Lucide Icons and Contributors),
// recopiées depuis lucide-static 1.84.0 : seules celles du site, sans dépendance.
type Forme =
  | { t: 'path'; d: string }
  | { t: 'rect'; x: number; y: number; w: number; h: number; rx: number }
  | { t: 'circle'; cx: number; cy: number; r: number };

const ICONES = {
  reseau: [
    { t: 'rect', x: 16, y: 16, w: 6, h: 6, rx: 1 },
    { t: 'rect', x: 2, y: 16, w: 6, h: 6, rx: 1 },
    { t: 'rect', x: 9, y: 2, w: 6, h: 6, rx: 1 },
    { t: 'path', d: 'M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3' },
    { t: 'path', d: 'M12 12V8' },
  ],
  serveur: [
    { t: 'rect', x: 2, y: 2, w: 20, h: 8, rx: 2 },
    { t: 'rect', x: 2, y: 14, w: 20, h: 8, rx: 2 },
    { t: 'path', d: 'M6 6h.01' },
    { t: 'path', d: 'M6 18h.01' },
  ],
  branche: [
    { t: 'path', d: 'M15 6a9 9 0 0 0-9 9V3' },
    { t: 'circle', cx: 18, cy: 6, r: 3 },
    { t: 'circle', cx: 6, cy: 18, r: 3 },
  ],
  activite: [
    { t: 'path', d: 'M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2' },
  ],
  conteneur: [
    { t: 'path', d: 'M22 7.7c0-.6-.4-1.2-.8-1.5l-6.3-3.9a1.72 1.72 0 0 0-1.7 0l-10.3 6c-.5.2-.9.8-.9 1.4v6.6c0 .5.4 1.2.8 1.5l6.3 3.9a1.72 1.72 0 0 0 1.7 0l10.3-6c.5-.3.9-1 .9-1.5Z' },
    { t: 'path', d: 'M10 21.9V14L2.1 9.1' },
    { t: 'path', d: 'm10 14 11.9-6.9' },
    { t: 'path', d: 'M14 19.8v-8.1' },
    { t: 'path', d: 'M18 17.5V9.4' },
  ],
  telecharger: [
    { t: 'path', d: 'M12 15V3' },
    { t: 'path', d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' },
    { t: 'path', d: 'm7 10 5 5 5-5' },
  ],
  courriel: [
    { t: 'path', d: 'm22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7' },
    { t: 'rect', x: 2, y: 4, w: 20, h: 16, rx: 2 },
  ],
  lienExterne: [
    { t: 'path', d: 'M15 3h6v6' },
    { t: 'path', d: 'M10 14 21 3' },
    { t: 'path', d: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6' },
  ],
  labo: [
    { t: 'path', d: 'M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2' },
    { t: 'path', d: 'M6.453 15h11.094' },
    { t: 'path', d: 'M8.5 2h7' },
  ],
  mallette: [
    { t: 'path', d: 'M12 12h.01' },
    { t: 'path', d: 'M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2' },
    { t: 'path', d: 'M22 13a18.15 18.15 0 0 1-20 0' },
    { t: 'rect', x: 2, y: 6, w: 20, h: 14, rx: 2 },
  ],
  menu: [
    { t: 'path', d: 'M4 5h16' },
    { t: 'path', d: 'M4 12h16' },
    { t: 'path', d: 'M4 19h16' },
  ],
  fermer: [
    { t: 'path', d: 'M18 6 6 18' },
    { t: 'path', d: 'm6 6 12 12' },
  ],
  fleche: [
    { t: 'path', d: 'M5 12h14' },
    { t: 'path', d: 'm12 5 7 7-7 7' },
  ],
  terminal: [
    { t: 'path', d: 'M12 19h8' },
    { t: 'path', d: 'm4 17 6-6-6-6' },
  ],
  envoi: [
    { t: 'path', d: 'M12 13v8' },
    { t: 'path', d: 'M5 16.75A7 7 0 1115.71 9h1.79a4.5 4.5 0 011.5 8.742' },
    { t: 'path', d: 'm9 16 3-3 3 3' },
  ],
  coche: [{ t: 'path', d: 'M20 6 9 17l-5-5' }],
  lieu: [
    { t: 'path', d: 'M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0' },
    { t: 'circle', cx: 12, cy: 10, r: 3 },
  ],
} satisfies Record<string, Forme[]>;

export type NomIcone = keyof typeof ICONES;

/** Icône décorative : toujours aria-hidden, le sens est porté par le texte voisin. */
@Component({
  selector: 'app-icone',
  host: { class: 'inline-flex shrink-0', 'aria-hidden': 'true' },
  template: `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
      stroke-linecap="round" stroke-linejoin="round" [attr.width]="taille()" [attr.height]="taille()" focusable="false">
      @for (f of formes(); track $index) {
        @switch (f.t) {
          @case ('path') { <svg:path [attr.d]="f.d" /> }
          @case ('rect') { <svg:rect [attr.x]="f.x" [attr.y]="f.y" [attr.width]="f.w" [attr.height]="f.h" [attr.rx]="f.rx" /> }
          @case ('circle') { <svg:circle [attr.cx]="f.cx" [attr.cy]="f.cy" [attr.r]="f.r" /> }
        }
      }
    </svg>
  `,
})
export class Icone {
  readonly nom = input.required<NomIcone>();
  readonly taille = input(20);
  protected readonly formes = computed<Forme[]>(() => ICONES[this.nom()]);
}
