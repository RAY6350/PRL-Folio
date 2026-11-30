import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { FieldTree, form, FormField, required, submit } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { AdminApi } from '../api/admin';
import { pasDIndexation } from './cadre-admin';

const CHAMP = 'mt-1 block w-full rounded border border-trait bg-surface px-3 py-2 text-encre aria-[invalid=true]:border-erreur';

@Component({
  selector: 'app-connexion',
  imports: [FormField, RouterLink],
  template: `
    <div class="mx-auto max-w-md px-4 py-12 sm:px-6 sm:py-16">
      <h1 class="text-[1.953rem] font-semibold leading-tight tracking-tight">Administration</h1>
      <p class="mt-2 text-discret">Connectez-vous pour gérer le contenu du site.</p>

      <form novalidate (submit)="connecter($event)" class="mt-8 space-y-5 rounded border border-trait bg-surface p-6">
        @let eEmail = erreur(f.email);
        <div>
          <label for="connexion-email" class="block font-medium">Email</label>
          <input id="connexion-email" type="email" autocomplete="username" [formField]="f.email" [class]="champ"
            [attr.aria-invalid]="eEmail ? 'true' : null" [attr.aria-describedby]="eEmail ? 'erreur-connexion-email' : null" />
          @if (eEmail) { <p id="erreur-connexion-email" class="mt-1 text-sm text-erreur">{{ eEmail }}</p> }
        </div>

        @let eMotDePasse = erreur(f.motDePasse);
        <div>
          <label for="connexion-mot-de-passe" class="block font-medium">Mot de passe</label>
          <input id="connexion-mot-de-passe" type="password" autocomplete="current-password" [formField]="f.motDePasse" [class]="champ"
            [attr.aria-invalid]="eMotDePasse ? 'true' : null"
            [attr.aria-describedby]="eMotDePasse ? 'erreur-connexion-mot-de-passe' : null" />
          @if (eMotDePasse) { <p id="erreur-connexion-mot-de-passe" class="mt-1 text-sm text-erreur">{{ eMotDePasse }}</p> }
        </div>

        <button type="submit" [disabled]="f().submitting()"
          class="w-full rounded border border-accent bg-accent px-4 py-2.5 font-medium text-sur-accent disabled:opacity-60">
          {{ f().submitting() ? 'Connexion…' : 'Se connecter' }}
        </button>

        <p aria-live="polite" class="font-medium text-erreur">{{ statut() }}</p>
      </form>

      <p class="mt-6"><a routerLink="/" class="text-accent underline underline-offset-4">Retour au site</a></p>
    </div>
  `,
})
export class Connexion {
  private readonly api = inject(AdminApi);
  private readonly router = inject(Router);
  /** Adresse demandée avant la connexion (paramètre ?returnUrl=, posé par la garde). */
  readonly returnUrl = input<string>();

  private readonly modele = signal({ email: '', motDePasse: '' });
  protected readonly f = form(this.modele, (c) => {
    required(c.email, { message: 'Indiquez votre email.' });
    required(c.motDePasse, { message: 'Indiquez votre mot de passe.' });
  });
  protected readonly statut = signal('');
  protected readonly champ = CHAMP;

  constructor() {
    pasDIndexation();
  }

  protected erreur(champ: FieldTree<string>): string | null {
    const etat = champ();
    return etat.touched() && etat.invalid() ? (etat.errors()[0]?.message ?? 'Valeur invalide.') : null;
  }

  protected async connecter(evenement: Event) {
    evenement.preventDefault();
    this.statut.set('');
    await submit(this.f, () => this.envoyer());
    // Erreur de saisie ou refus du serveur : retour au premier champ à corriger (ou à l'email).
    if (this.statut() || this.f().invalid()) {
      ([this.f.email, this.f.motDePasse].find((c) => c().invalid()) ?? this.f.email)().focusBoundControl();
    }
  }

  private async envoyer() {
    const { email, motDePasse } = this.modele();
    try {
      await this.api.connexion(email, motDePasse);
    } catch (e) {
      const status = e instanceof HttpErrorResponse ? e.status : 0;
      this.statut.set(
        status === 401
          ? 'Email ou mot de passe incorrect.'
          : status === 429
            ? 'Trop de tentatives. Réessayez dans 15 minutes.'
            : "La connexion n'a pas abouti. Réessayez dans un instant.",
      );
      return;
    }
    const retour = this.returnUrl();
    await this.router.navigateByUrl(retour?.startsWith('/admin') ? retour : '/admin');
  }
}
