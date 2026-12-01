import { Component, ElementRef, inject, Injector, input, model, signal } from '@angular/core';
import { Competence, LIBELLES_STATUT, StatutCompetence } from '../data/types';
import { BOUTON_LISTE, BOUTON_SECONDAIRE, CHAMP, deplacer, focaliserApresRendu } from './formulaire';

/** Compétence en cours d'édition : son texte anglais la suit quand on la déplace ('' = non traduit). */
export interface CompetenceEditee extends Competence {
  texteEn: string;
}

/**
 * Compétences d'un domaine : texte + statut (production, lab, apprentissage), dans l'ordre d'affichage.
 * Même comportement que ChampListe (boutons nommés, focus qui suit l'élément déplacé).
 */
@Component({
  selector: 'app-champ-competences',
  template: `
    <fieldset>
      <legend class="font-medium">Compétences</legend>
      @if (valeurs().length) {
        <ol class="mt-2 space-y-2">
          @for (c of valeurs(); track $index; let i = $index, premier = $first, dernier = $last) {
            <li class="flex flex-wrap items-center gap-2">
              <input type="text" [id]="id() + '-' + i" [value]="c.texte" (change)="modifier(i, { texte: $any($event.target).value })"
                [attr.aria-label]="'Compétence ' + (i + 1)" [attr.aria-invalid]="erreur() ? 'true' : null"
                [attr.aria-describedby]="erreur() ? id() + '-erreur' : null" [class]="champ + ' mt-0 min-w-0 flex-1 basis-52'" />
              <input type="text" lang="en" [id]="id() + '-' + i + '-en'" [value]="c.texteEn" (change)="modifier(i, { texteEn: $any($event.target).value })"
                [attr.aria-label]="'Compétence ' + (i + 1) + ' en anglais (facultatif)'" placeholder="EN"
                [class]="champ + ' mt-0 min-w-0 flex-1 basis-52'" />
              <select [id]="id() + '-' + i + '-statut'" [value]="c.statut" [class]="champ + ' mt-0 w-auto'"
                (change)="modifier(i, { statut: $any($event.target).value })" [attr.aria-label]="'Statut de ' + nom(c, i)">
                @for (s of statuts; track s) { <option [value]="s" [selected]="s === c.statut">{{ libelles[s] }}</option> }
              </select>
              <span class="flex gap-2">
                <button type="button" [class]="bouton" data-action="monter" [attr.aria-disabled]="premier ? 'true' : null"
                  [attr.aria-label]="'Monter ' + nom(c, i)" (click)="bouger(i, -1)">Monter</button>
                <button type="button" [class]="bouton" data-action="descendre" [attr.aria-disabled]="dernier ? 'true' : null"
                  [attr.aria-label]="'Descendre ' + nom(c, i)" (click)="bouger(i, 1)">Descendre</button>
                <button type="button" [class]="bouton" data-action="supprimer"
                  [attr.aria-label]="'Supprimer ' + nom(c, i)" (click)="supprimer(i)">Supprimer</button>
              </span>
            </li>
          }
        </ol>
      } @else {
        <p class="mt-1 text-sm text-discret">Aucune compétence.</p>
      }

      <div class="mt-3 flex flex-wrap items-end gap-2">
        <div class="min-w-0 flex-1 basis-52">
          <label [for]="id() + '-ajout'" class="block text-sm">Nouvelle compétence</label>
          <input type="text" [id]="id() + '-ajout'" [class]="champ" (keydown.enter)="$event.preventDefault(); ajouter()" />
        </div>
        <div>
          <label [for]="id() + '-ajout-statut'" class="block text-sm">Statut</label>
          <select [id]="id() + '-ajout-statut'" [class]="champ + ' w-auto'">
            @for (s of statuts; track s) { <option [value]="s">{{ libelles[s] }}</option> }
          </select>
        </div>
        <button type="button" [class]="boutonAjout" aria-label="Ajouter la compétence" (click)="ajouter()">Ajouter</button>
      </div>
      @if (erreur()) { <p [id]="id() + '-erreur'" class="mt-1 text-sm text-erreur">{{ erreur() }}</p> }
      <p aria-live="polite" class="sr-only">{{ annonce() }}</p>
    </fieldset>
  `,
})
export class ChampCompetences {
  readonly valeurs = model<CompetenceEditee[]>([]);
  /** Préfixe des id (unique dans la page). */
  readonly id = input.required<string>();
  readonly erreur = input<string | null>(null);

  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly annonce = signal('');
  protected readonly statuts = Object.keys(LIBELLES_STATUT) as StatutCompetence[];
  protected readonly libelles = LIBELLES_STATUT;
  protected readonly champ = CHAMP;
  protected readonly bouton = BOUTON_LISTE;
  protected readonly boutonAjout = BOUTON_SECONDAIRE + ' py-2';

  protected nom(c: Competence, i: number): string {
    return c.texte.trim() ? `« ${c.texte.trim()} »` : `la compétence ${i + 1}`;
  }

  protected modifier(i: number, changement: Partial<CompetenceEditee>) {
    this.valeurs.update((v) => v.map((c, j) => (j === i ? { ...c, ...changement } : c)));
  }

  protected ajouter() {
    const texte = this.hote.nativeElement.querySelector<HTMLInputElement>(`[id="${this.id()}-ajout"]`);
    const statut = this.hote.nativeElement.querySelector<HTMLSelectElement>(`[id="${this.id()}-ajout-statut"]`);
    const valeur = texte?.value.trim();
    if (!texte || !statut || !valeur) return;
    this.valeurs.update((v) => [...v, { texte: valeur, statut: statut.value as StatutCompetence, texteEn: '' }]);
    texte.value = '';
    this.annonce.set(`« ${valeur} » ajoutée.`);
  }

  protected bouger(i: number, sens: -1 | 1) {
    const vers = i + sens;
    if (vers < 0 || vers >= this.valeurs().length) return;
    const c = this.valeurs()[i];
    this.valeurs.update((v) => deplacer(v, i, vers));
    this.annonce.set(`${this.nom(c, vers)} déplacée en position ${vers + 1} sur ${this.valeurs().length}.`);
    this.focaliser(`li:nth-child(${vers + 1}) [data-action="${sens < 0 ? 'monter' : 'descendre'}"]`);
  }

  protected supprimer(i: number) {
    const c = this.valeurs()[i];
    this.valeurs.update((v) => v.filter((_, j) => j !== i));
    this.annonce.set(`${this.nom(c, i)} supprimée.`);
    const reste = this.valeurs().length;
    this.focaliser(reste ? `li:nth-child(${Math.min(i, reste - 1) + 1}) [data-action="supprimer"]` : `[id="${this.id()}-ajout"]`);
  }

  private focaliser(selecteur: string) {
    focaliserApresRendu(this.injector, () => this.hote.nativeElement, selecteur);
  }
}
