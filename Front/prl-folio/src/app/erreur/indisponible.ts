import { Component, DestroyRef, inject, RESPONSE_INIT } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { textes } from '../i18n/textes';

@Component({
  selector: 'app-indisponible',
  template: `
    <div class="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 class="text-[1.953rem] font-semibold leading-tight tracking-tight sm:text-[2.441rem]">{{ t().indisponible.titre }}</h1>
      <p class="mt-4 max-w-prose text-discret">{{ t().indisponible.texte }}</p>
    </div>
  `,
})
export class Indisponible {
  protected readonly t = textes();

  constructor() {
    inject(Title).setTitle(this.t().indisponible.onglet);
    // Erreur passagère : pas d'indexation, retirée en quittant la page (comme Introuvable).
    const meta = inject(Meta);
    meta.updateTag({ name: 'robots', content: 'noindex' });
    inject(DestroyRef).onDestroy(() => meta.removeTag('name="robots"'));
    // Rendu serveur : 503, l'API n'a pas répondu (erreur ou délai de 5 s dépassé).
    const reponse = inject(RESPONSE_INIT, { optional: true });
    if (reponse) reponse.status = 503;
  }
}
