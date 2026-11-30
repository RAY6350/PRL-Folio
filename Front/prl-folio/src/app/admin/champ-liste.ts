import { Component, computed, ElementRef, inject, Injector, input, model, signal } from '@angular/core';
import { BOUTON_LISTE, BOUTON_SECONDAIRE, CHAMP, deplacer, focaliserApresRendu } from './formulaire';

/**
 * Éditeur de liste ordonnée (compétences, réalisations, stack…) : Ajouter, Monter, Descendre, Supprimer.
 * Chaque bouton nomme l'élément (« Monter « Docker » ») ; après un déplacement, le focus suit l'élément.
 * Avec `choix`, les éléments se prennent dans une liste fermée (slugs de projets) et ne se modifient pas.
 */
@Component({
  selector: 'app-champ-liste',
  template: `
    <fieldset>
      <legend class="font-medium">{{ libelle() }}</legend>
      @if (valeurs().length) {
        <ol class="mt-2 space-y-2">
          @for (valeur of valeurs(); track $index; let i = $index, premier = $first, dernier = $last) {
            <li class="flex flex-wrap items-center gap-2">
              @if (choix()) {
                <span class="min-w-0 flex-1 break-words">{{ valeur }}</span>
              } @else {
                <input type="text" [id]="id() + '-' + i" [value]="valeur" (change)="modifier(i, $event)"
                  [attr.aria-label]="libelle() + ', élément ' + (i + 1)" [attr.aria-invalid]="erreur() ? 'true' : null"
                  [attr.aria-describedby]="erreur() ? id() + '-erreur' : null" [class]="champ + ' mt-0 min-w-0 flex-1 basis-60'" />
              }
              <span class="flex gap-2">
                <button type="button" [class]="bouton" data-action="monter" [attr.aria-disabled]="premier ? 'true' : null"
                  [attr.aria-label]="'Monter ' + nom(valeur, i)" (click)="bouger(i, -1)">Monter</button>
                <button type="button" [class]="bouton" data-action="descendre" [attr.aria-disabled]="dernier ? 'true' : null"
                  [attr.aria-label]="'Descendre ' + nom(valeur, i)" (click)="bouger(i, 1)">Descendre</button>
                <button type="button" [class]="bouton" data-action="supprimer"
                  [attr.aria-label]="'Supprimer ' + nom(valeur, i)" (click)="supprimer(i)">Supprimer</button>
              </span>
            </li>
          }
        </ol>
      } @else {
        <p class="mt-1 text-sm text-discret">Aucun élément.</p>
      }

      <div class="mt-3 flex flex-wrap items-end gap-2">
        <div class="min-w-0 flex-1 basis-60">
          <label [for]="id() + '-ajout'" class="block text-sm">Nouvel élément</label>
          @if (choix()) {
            <select [id]="id() + '-ajout'" [class]="champ"
              [attr.aria-invalid]="erreur() ? 'true' : null" [attr.aria-describedby]="erreur() ? id() + '-erreur' : null">
              <option value="">Choisir…</option>
              @for (c of restants(); track c) { <option [value]="c">{{ c }}</option> }
            </select>
          } @else {
            <input type="text" [id]="id() + '-ajout'" [class]="champ"
              (keydown.enter)="$event.preventDefault(); ajouter()"
              [attr.aria-invalid]="erreur() ? 'true' : null" [attr.aria-describedby]="erreur() ? id() + '-erreur' : null" />
          }
        </div>
        <button type="button" [class]="boutonAjout" [attr.aria-label]="'Ajouter à ' + libelle()" (click)="ajouter()">Ajouter</button>
      </div>
      @if (erreur()) { <p [id]="id() + '-erreur'" class="mt-1 text-sm text-erreur">{{ erreur() }}</p> }
      <p aria-live="polite" class="sr-only">{{ annonce() }}</p>
    </fieldset>
  `,
})
export class ChampListe {
  readonly valeurs = model<string[]>([]);
  readonly libelle = input.required<string>();
  /** Préfixe des id (unique dans la page). */
  readonly id = input.required<string>();
  readonly erreur = input<string | null>(null);
  /** Liste fermée des valeurs possibles (sinon saisie libre). */
  readonly choix = input<string[] | null>(null);

  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly annonce = signal('');
  protected readonly restants = computed(() => (this.choix() ?? []).filter((c) => !this.valeurs().includes(c)));
  protected readonly champ = CHAMP;
  protected readonly bouton = BOUTON_LISTE;
  protected readonly boutonAjout = BOUTON_SECONDAIRE + ' py-2';

  protected nom(valeur: string, i: number): string {
    return valeur.trim() ? `« ${valeur.trim()} »` : `l'élément ${i + 1}`;
  }

  protected ajouter() {
    const champ = this.hote.nativeElement.querySelector<HTMLInputElement | HTMLSelectElement>(this.ajout());
    const valeur = champ?.value.trim();
    if (!champ || !valeur) return;
    this.valeurs.update((v) => [...v, valeur]);
    champ.value = '';
    this.annonce.set(`« ${valeur} » ajouté.`);
  }

  protected modifier(i: number, evenement: Event) {
    const valeur = (evenement.target as HTMLInputElement).value;
    this.valeurs.update((v) => v.map((x, j) => (j === i ? valeur : x)));
  }

  protected bouger(i: number, sens: -1 | 1) {
    const vers = i + sens;
    if (vers < 0 || vers >= this.valeurs().length) return;
    const valeur = this.valeurs()[i];
    this.valeurs.update((v) => deplacer(v, i, vers));
    this.annonce.set(`${this.nom(valeur, vers)} déplacé en position ${vers + 1} sur ${this.valeurs().length}.`);
    // Les lignes restent en place (suivies par position) : le focus va au même bouton de la nouvelle ligne.
    const action = sens < 0 ? 'monter' : 'descendre';
    this.focaliser(`li:nth-child(${vers + 1}) [data-action="${action}"]`);
  }

  protected supprimer(i: number) {
    const valeur = this.valeurs()[i];
    this.valeurs.update((v) => v.filter((_, j) => j !== i));
    this.annonce.set(`${this.nom(valeur, i)} supprimé.`);
    const reste = this.valeurs().length;
    this.focaliser(reste ? `li:nth-child(${Math.min(i, reste - 1) + 1}) [data-action="supprimer"]` : this.ajout());
  }

  private ajout() {
    return `[id="${this.id()}-ajout"]`;
  }

  private focaliser(selecteur: string) {
    focaliserApresRendu(this.injector, () => this.hote.nativeElement, selecteur);
  }
}
