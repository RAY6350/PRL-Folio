import { Component, input } from '@angular/core';
import { Profil } from '../data/types';
import { Icone } from '../mise-en-page/icone';
import { FormulaireContact } from './formulaire-contact';

@Component({
  selector: 'app-contact',
  imports: [FormulaireContact, Icone],
  template: `
    <section id="contact" tabindex="-1" aria-labelledby="titre-contact" class="border-t border-trait outline-none">
      <div class="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1fr_1.25fr] lg:gap-14">
        <div>
          <p class="surtitre">05 — Contact</p>
          <h2 id="titre-contact" class="mt-2 text-3xl font-bold sm:text-4xl">Travaillons ensemble</h2>
          <p class="mt-4 max-w-prose text-discret">
            Pour un poste ou une mission en administration systèmes et réseaux ou en DevOps, le plus simple est de
            m'écrire. Je suis basé à {{ profil().ville }}.
          </p>
          <ul class="mt-8 space-y-3">
            <li>
              <a [href]="'mailto:' + profil().email" class="carte carte-interactive flex items-center gap-4 p-4">
                <span class="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-nuit text-cyan"><app-icone nom="courriel" [taille]="18" /></span>
                <span class="min-w-0"><span aria-hidden="true" class="block text-sm text-discret">Email</span><span class="block break-all font-medium">{{ profil().email }}</span></span>
              </a>
            </li>
            <li>
              <a [href]="profil().linkedin" target="_blank" rel="me noopener" class="carte carte-interactive flex items-center gap-4 p-4">
                <span class="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-nuit text-cyan"><app-icone nom="lienExterne" [taille]="18" /></span>
                <span><span aria-hidden="true" class="block text-sm text-discret">Réseau professionnel</span><span class="block font-medium">Profil LinkedIn<span class="sr-only"> (nouvel onglet)</span></span></span>
              </a>
            </li>
            <li>
              <a [href]="profil().cv" download class="carte carte-interactive flex items-center gap-4 p-4">
                <span class="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-nuit text-cyan"><app-icone nom="telecharger" [taille]="18" /></span>
                <span><span aria-hidden="true" class="block text-sm text-discret">Curriculum vitae</span><span class="block font-medium">Télécharger le CV (PDF)</span></span>
              </a>
            </li>
          </ul>
        </div>
        <div class="carte p-6 sm:p-8">
          <app-formulaire-contact />
        </div>
      </div>
    </section>
  `,
})
export class Contact {
  readonly profil = input.required<Profil>();
}
