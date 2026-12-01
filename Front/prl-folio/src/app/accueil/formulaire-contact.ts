import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { afterNextRender, Component, inject, signal } from '@angular/core';
import {
  email,
  FieldTree,
  form,
  FormField,
  maxLength,
  minLength,
  required,
  SchemaPathTree,
  submit,
  TreeValidationResult,
} from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { Icone } from '../mise-en-page/icone';

const VIDE = { nom: '', email: '', entreprise: '', message: '', siteWeb: '' };
type Statut = 'succes' | 'trop' | 'erreur' | null;

// Mêmes limites et mêmes messages que l'API (ContactController).
const schemaContact = (c: SchemaPathTree<typeof VIDE>) => {
  required(c.nom, { message: 'Indiquez votre nom.' });
  maxLength(c.nom, 100, { message: '100 caractères au maximum.' });
  required(c.email, { message: 'Indiquez votre adresse email.' });
  email(c.email, { message: 'Adresse email invalide.' });
  maxLength(c.email, 200, { message: '200 caractères au maximum.' });
  maxLength(c.entreprise, 150, { message: '150 caractères au maximum.' });
  required(c.message, { message: 'Écrivez votre message.' });
  minLength(c.message, 20, { message: 'Entre 20 et 3000 caractères.' });
  maxLength(c.message, 3000, { message: 'Entre 20 et 3000 caractères.' });
};

const CHAMP = 'champ';

@Component({
  selector: 'app-formulaire-contact',
  imports: [FormField, Icone],
  template: `
    <form novalidate (submit)="envoyer($event)" class="relative space-y-5" aria-labelledby="titre-formulaire">
      <h3 id="titre-formulaire" class="text-xl font-semibold">Envoyer un message</h3>
      <p class="-mt-3 text-sm text-discret">Votre message m'arrive directement ; je vous réponds par email.</p>

      @let eNom = erreur(f.nom);
      <div>
        <label for="contact-nom" class="block font-medium">Nom (obligatoire)</label>
        <input id="contact-nom" type="text" autocomplete="name" [formField]="f.nom" [class]="champ"
          [attr.aria-invalid]="eNom ? 'true' : null" [attr.aria-describedby]="eNom ? 'erreur-nom' : null" />
        @if (eNom) { <p id="erreur-nom" class="mt-1 text-sm text-erreur">{{ eNom }}</p> }
      </div>

      @let eEmail = erreur(f.email);
      <div>
        <label for="contact-email" class="block font-medium">Email (obligatoire)</label>
        <input id="contact-email" type="email" autocomplete="email" [formField]="f.email" [class]="champ"
          [attr.aria-invalid]="eEmail ? 'true' : null" [attr.aria-describedby]="eEmail ? 'erreur-email' : null" />
        @if (eEmail) { <p id="erreur-email" class="mt-1 text-sm text-erreur">{{ eEmail }}</p> }
      </div>

      @let eEntreprise = erreur(f.entreprise);
      <div>
        <label for="contact-entreprise" class="block font-medium">Entreprise (facultatif)</label>
        <input id="contact-entreprise" type="text" autocomplete="organization" [formField]="f.entreprise" [class]="champ"
          [attr.aria-invalid]="eEntreprise ? 'true' : null" [attr.aria-describedby]="eEntreprise ? 'erreur-entreprise' : null" />
        @if (eEntreprise) { <p id="erreur-entreprise" class="mt-1 text-sm text-erreur">{{ eEntreprise }}</p> }
      </div>

      @let eMessage = erreur(f.message);
      <div>
        <label for="contact-message" class="block font-medium">Message (obligatoire)</label>
        <p id="aide-message" class="text-sm text-discret">Entre 20 et 3000 caractères.</p>
        <textarea id="contact-message" rows="6" [formField]="f.message" [class]="champ"
          [attr.aria-invalid]="eMessage ? 'true' : null" [attr.aria-describedby]="eMessage ? 'aide-message erreur-message' : 'aide-message'"></textarea>
        @if (eMessage) { <p id="erreur-message" class="mt-1 text-sm text-erreur">{{ eMessage }}</p> }
      </div>

      <!-- Champ piège : invisible et hors du clavier ; un robot qui le remplit est ignoré par l'API. -->
      <div aria-hidden="true" class="absolute -left-[10000px] size-px overflow-hidden">
        <label for="contact-site-web">Site web (laisser vide)</label>
        <input id="contact-site-web" type="text" tabindex="-1" autocomplete="off" [formField]="f.siteWeb" />
      </div>

      <!-- Inactif jusqu'à l'hydratation : un envoi natif rechargerait la page et perdrait le message saisi. -->
      <button type="submit" [disabled]="!ouvertA() || f().submitting()"
        class="bouton bouton-primaire disabled:opacity-60">
        <app-icone nom="envoi" [taille]="18" />{{ f().submitting() ? 'Envoi en cours…' : 'Envoyer le message' }}
      </button>

      <p aria-live="polite" class="font-medium" [class.text-succes]="statut() === 'succes'" [class.text-erreur]="statut() === 'trop' || statut() === 'erreur'">
        @switch (statut()) {
          @case ('succes') { Merci, votre message est bien arrivé. Je vous réponds rapidement. }
          @case ('trop') { Trop de messages envoyés. Réessayez dans une heure, ou écrivez-moi directement par email. }
          @case ('erreur') { L'envoi n'a pas fonctionné. Écrivez-moi directement par email. }
        }
      </p>
    </form>
  `,
})
export class FormulaireContact {
  private readonly http = inject(HttpClient);
  private readonly modele = signal({ ...VIDE });
  protected readonly f = form(this.modele, schemaContact);
  protected readonly statut = signal<Statut>(null);
  protected readonly champ = CHAMP;
  private readonly visibles = [this.f.nom, this.f.email, this.f.entreprise, this.f.message];
  /** Pris dans le navigateur après l'hydratation, jamais pendant le rendu serveur (0 avant). */
  protected readonly ouvertA = signal(0);

  constructor() {
    afterNextRender(() => this.ouvertA.set(Date.now()));
  }

  protected erreur(champ: FieldTree<string>): string | null {
    const etat = champ();
    return etat.touched() && etat.invalid() ? (etat.errors()[0]?.message ?? 'Valeur invalide.') : null;
  }

  protected async envoyer(evenement: Event) {
    evenement.preventDefault();
    this.statut.set(null);
    await submit(this.f, () => this.poster());
    this.visibles.find((c) => c().invalid())?.().focusBoundControl();
  }

  private async poster(): Promise<TreeValidationResult> {
    const ouvertDepuisMs = Date.now() - this.ouvertA();
    try {
      // 201 accepté, 202 ignoré en silence (robot présumé) : succès dans les deux cas.
      await firstValueFrom(this.http.post('/api/contact', { ...this.modele(), ouvertDepuisMs }));
      this.statut.set('succes');
      this.modele.set({ ...VIDE });
      this.f().reset();
      return undefined;
    } catch (e) {
      const erreurs: Record<string, string> = (e instanceof HttpErrorResponse && e.status === 400 && e.error?.erreurs) || {};
      const parChamp = this.visibles
        .filter((c) => c().keyInParent() in erreurs)
        .map((c) => ({ fieldTree: c, kind: 'serveur', message: erreurs[c().keyInParent()] }));
      if (parChamp.length) return parChamp;
      this.statut.set(e instanceof HttpErrorResponse && e.status === 429 ? 'trop' : 'erreur');
      return undefined;
    }
  }
}
