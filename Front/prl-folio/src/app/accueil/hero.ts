import { NgOptimizedImage } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Profil } from '../data/types';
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
          <h2 class="mt-4 text-sm text-discret">{{ t().hero.apprentissage }}</h2>
          <ul class="mt-2 flex flex-wrap gap-2">
            @for (s of enApprentissage; track s) {
              <li class="badge border-dashed font-mono text-[0.78rem]">{{ s }}</li>
            }
          </ul>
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
          <p class="mx-auto mt-8 flex w-fit max-w-56 items-center gap-2.5 rounded-2xl border border-trait bg-surface px-4 py-2 text-sm font-medium sm:max-w-72">
            <span aria-hidden="true" class="size-2.5 shrink-0 rounded-full bg-emerald-500"></span>{{ t().hero.ouvert }}
          </p>
        </div>
      </div>
    </div>
  `,
})
export class Hero {
  readonly profil = input.required<Profil>();
  protected readonly t = textes();
  // Domaines réellement pratiqués (voir les cartes « Domaines » pour le détail et le statut de chaque compétence).
  protected readonly specialites = ['MikroTik', 'Linux', 'Docker', 'Windows Server', 'Zabbix', 'LibreNMS', 'Monitoror', 'GitHub Actions'];
  protected readonly enApprentissage = ['Grafana', 'Prometheus'];
}
