import { NgOptimizedImage } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Profil, Projet } from '../data/types';
import { Icone } from '../mise-en-page/icone';
import { textes } from '../i18n/textes';

@Component({
  selector: 'app-hero',
  imports: [NgOptimizedImage, Icone, RouterLink],
  template: `
    <div class="relative overflow-hidden">
      <!-- Trame discrète « plan réseau » en fond, purement décorative. -->
      <div aria-hidden="true" class="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgb(16_29_53/0.07)_1px,transparent_0)] bg-[size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"></div>
      <div class="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.35fr_1fr] md:py-20 lg:gap-16">
        <div class="order-2 md:order-1">
          <p class="surtitre inline-flex items-center gap-1.5">
            <app-icone nom="lieu" [taille]="15" />{{ profil().ville }}
          </p>
          <h1 class="mt-3 text-[2.25rem] font-bold leading-[1.1] sm:text-5xl">{{ profil().nom }}</h1>
          <p class="mt-3 text-xl font-medium text-accent sm:text-2xl">{{ profil().titre }}</p>
          <p class="mt-5 max-w-prose text-[1.05rem] text-discret">{{ profil().accroche }}</p>

          <ul class="mt-7 flex flex-wrap gap-3">
            <li>
              <a [href]="profil().cv" download class="bouton bouton-primaire">
                <app-icone nom="telecharger" [taille]="18" />{{ t().hero.telechargerCv }}{{ profil().cvLangue === t().lang ? '' : t().cvAutreLangue }}<span class="sr-only">{{ t().pdf }}</span></a>
            </li>
            <li>
              <a [href]="'mailto:' + profil().email" class="bouton bouton-secondaire"><app-icone nom="courriel" [taille]="18" />{{ t().hero.contacter }}</a>
            </li>
            <li>
              <a [href]="profil().linkedin" target="_blank" rel="me noopener" class="bouton bouton-secondaire">
                LinkedIn<app-icone nom="lienExterne" [taille]="16" /><span class="sr-only">{{ t().nouvelOnglet }}</span></a>
            </li>
          </ul>

          <!-- CV en ligne : les deux versions (mêmes données, présentées pour les réseaux ou pour le DevOps). -->
          <p class="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span class="text-discret">{{ t().hero.cvEnLigne }} :</span>
            <a [routerLink]="t().chemins.cv" class="font-medium text-accent underline-offset-4 hover:underline">{{ t().cv.orientations.reseau.libelle }}</a>
            <a [routerLink]="t().chemins.cvDevops" class="font-medium text-accent underline-offset-4 hover:underline">{{ t().cv.orientations.devops.libelle }}</a>
          </p>

          <h2 class="sr-only">{{ t().hero.specialites }}</h2>
          <ul class="mt-8 flex flex-wrap gap-2">
            @for (s of specialites; track s) {
              <li class="badge font-mono text-[0.78rem]">{{ s }}</li>
            }
          </ul>

          <!-- Repères calculés sur les projets du site (statut saisi dans l'administration) : jamais écrits à la main. -->
          @if (reperes().length) {
            <h2 class="sr-only">{{ t().hero.reperesTitre }}</h2>
            <dl class="mt-8 flex flex-wrap gap-x-8 gap-y-4 border-t border-trait pt-6">
              @for (repere of reperes(); track repere.cle) {
                <!-- Dans le HTML : le libellé (dt) puis le nombre (dd), comme il se lit ; à l'écran, le nombre passe devant. -->
                <div class="flex items-baseline gap-2">
                  <dt class="text-sm text-discret">{{ repere.libelle }}</dt>
                  <dd class="order-first font-titre text-3xl font-bold text-accent">{{ repere.nombre }}</dd>
                </div>
              }
            </dl>
          }
        </div>

        <div class="order-1 justify-self-center md:order-2 md:justify-self-end">
          <div class="relative">
            <!-- Cadre décalé : seul ornement de la photo. -->
            <div aria-hidden="true" class="absolute -bottom-3 -right-3 h-full w-full rounded-2xl border-2 border-cyan/60"></div>
            <img
              [ngSrc]="profil().photo.src"
              [width]="profil().photo.largeur"
              [height]="profil().photo.hauteur"
              [alt]="profil().photo.alt"
              priority
              class="relative size-56 rounded-2xl border border-trait bg-surface object-cover shadow-[0_20px_40px_-20px_rgb(16_29_53/0.45)] sm:size-72"
            />
          </div>
        </div>
      </div>
    </div>
  `,
})
export class Hero {
  readonly profil = input.required<Profil>();
  readonly projets = input<Projet[]>([]);
  protected readonly t = textes();
  protected readonly reperes = computed(() => {
    const projets = this.projets();
    const production = projets.filter((p) => p.type === 'production');
    const nombres = {
      enLigne: production.filter((p) => (p.statut ?? (p.lien ? 'en-ligne' : 'interne')) === 'en-ligne').length,
      interne: production.filter((p) => (p.statut ?? (p.lien ? 'en-ligne' : 'interne')) === 'interne').length,
      labs: projets.filter((p) => p.type === 'lab').length,
    };
    const libelles = this.t().hero.reperes;
    return (Object.keys(nombres) as (keyof typeof nombres)[])
      .filter((cle) => nombres[cle] > 0)
      .map((cle) => ({ cle, nombre: nombres[cle], libelle: libelles[cle](nombres[cle]) }));
  });
  // Domaines réellement pratiqués (voir les cartes « Domaines » pour le détail et le statut de chaque compétence).
  protected readonly specialites = ['MikroTik', 'Linux', 'Docker', 'Windows Server', 'Zabbix', 'GitHub Actions'];
}
