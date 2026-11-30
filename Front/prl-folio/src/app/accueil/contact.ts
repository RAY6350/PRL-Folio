import { Component, input } from '@angular/core';
import { Profil } from '../data/types';
import { FormulaireContact } from './formulaire-contact';

@Component({
  selector: 'app-contact',
  imports: [FormulaireContact],
  template: `
    <section id="contact" tabindex="-1" aria-labelledby="titre-contact" class="border-t border-trait outline-none">
      <div class="mx-auto grid max-w-5xl gap-10 px-4 py-12 sm:px-6 sm:py-16 md:grid-cols-2">
        <div>
          <h2 id="titre-contact" class="text-[1.563rem] font-semibold tracking-tight">Contact</h2>
          <p class="mt-4 max-w-prose text-discret">Pour un poste ou une mission, le plus simple est de m'écrire. Je suis basé à {{ profil().ville }}.</p>
          <ul class="mt-6 space-y-2">
            <li>Email : <a [href]="'mailto:' + profil().email" class="break-all text-accent underline underline-offset-4">{{ profil().email }}</a></li>
            <li>
              <a [href]="profil().linkedin" target="_blank" rel="me noopener" class="text-accent underline underline-offset-4"
                >Profil LinkedIn<span class="sr-only"> (nouvel onglet)</span></a
              >
            </li>
            <li>
              <a [href]="profil().cv" download class="text-accent underline underline-offset-4">Télécharger le CV (PDF)</a>
            </li>
          </ul>
        </div>
        <app-formulaire-contact />
      </div>
    </section>
  `,
})
export class Contact {
  readonly profil = input.required<Profil>();
}
