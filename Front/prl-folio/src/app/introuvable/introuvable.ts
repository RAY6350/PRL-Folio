import { Component, DestroyRef, inject, RESPONSE_INIT } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-introuvable',
  imports: [RouterLink],
  template: `
    <div class="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 class="text-[1.953rem] font-semibold leading-tight tracking-tight sm:text-[2.441rem]">Page introuvable</h1>
      <p class="mt-4 max-w-prose text-discret">Cette adresse ne correspond à aucune page du site. Elle a peut-être changé ou été mal saisie.</p>
      <p class="mt-6">
        <a routerLink="/" class="inline-block rounded border border-accent px-4 py-2.5 font-medium text-accent">Retour à l'accueil</a>
      </p>
    </div>
  `,
})
export class Introuvable {
  constructor() {
    inject(Title).setTitle('Page introuvable — Pepe Raymond Lamah');
    // Page d'erreur : pas d'indexation. On retire la consigne en la quittant, les autres pages restent indexables.
    const meta = inject(Meta);
    meta.updateTag({ name: 'robots', content: 'noindex' });
    inject(DestroyRef).onDestroy(() => meta.removeTag('name="robots"'));
    // Rendu serveur : répondre 404 (adresse inconnue ou projet inexistant), comme le faisait nginx en v1.
    const reponse = inject(RESPONSE_INIT, { optional: true });
    if (reponse) reponse.status = 404;
  }
}
