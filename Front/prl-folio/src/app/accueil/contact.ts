import { Component } from '@angular/core';
import { PROFIL } from '../data/profil';

@Component({
  selector: 'app-contact',
  template: `
    <section id="contact" tabindex="-1" aria-labelledby="titre-contact" class="border-t border-trait outline-none">
      <div class="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
        <h2 id="titre-contact" class="text-[1.563rem] font-semibold tracking-tight">Contact</h2>
        <p class="mt-4 max-w-prose text-discret">Pour un poste ou une mission, le plus simple est de m'écrire. Je suis basé à {{ profil.ville }}.</p>
        <ul class="mt-6 space-y-2">
          <li>Email : <a [href]="'mailto:' + profil.email" class="text-accent underline underline-offset-4">{{ profil.email }}</a></li>
          <li>
            LinkedIn :
            <a [href]="profil.linkedin" target="_blank" rel="me noopener" class="text-accent underline underline-offset-4"
              >Pepe Raymond Lamah<span class="sr-only"> (nouvel onglet)</span></a
            >
          </li>
          <li>
            CV : <a [href]="profil.cv" download class="text-accent underline underline-offset-4">télécharger le PDF</a>
          </li>
        </ul>
      </div>
    </section>
  `,
})
export class Contact {
  protected readonly profil = PROFIL;
}
