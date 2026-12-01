import { NgOptimizedImage } from '@angular/common';
import { Component, computed, effect, inject, input } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { projetResource } from '../api/contenu';
import { textes } from '../i18n/textes';
import { Indisponible } from '../erreur/indisponible';
import { Introuvable } from '../introuvable/introuvable';
import { apercuDePartage } from '../mise-en-page/apercu';
import { SchemaDeploiement } from './schema-deploiement';

@Component({
  selector: 'app-page-projet',
  imports: [NgOptimizedImage, RouterLink, Introuvable, Indisponible, SchemaDeploiement],
  template: `
    @if (projet(); as projet) {
      <article class="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <nav [attr.aria-label]="t().projet.filAriane" class="text-sm text-discret">
          <ol class="flex flex-wrap gap-x-2">
            <li><a [routerLink]="t().chemins.accueil" class="underline underline-offset-4 hover:text-accent">{{ t().projet.accueil }}</a> <span aria-hidden="true">/</span></li>
            <li>
              <a [routerLink]="t().chemins.accueil" fragment="projets" class="underline underline-offset-4 hover:text-accent">{{ t().projets.titre }}</a>
              <span aria-hidden="true">/</span>
            </li>
            <li aria-current="page" class="text-encre">{{ projet.nom }}</li>
          </ol>
        </nav>

        <p class="surtitre mt-10">{{ projet.type === 'lab' ? t().projet.labo : t().projet.professionnel }}</p>
        <h1 class="mt-2 text-4xl font-bold leading-tight sm:text-5xl">{{ projet.nom }}</h1>
        <p class="mt-4 max-w-prose text-lg text-discret">
          @if (projet.type === 'lab') { <span class="font-semibold text-encre">{{ t().projet.objectif }}</span> }{{ projet.resume }}
        </p>
        @if (projet.lien; as lien) {
          <p class="mt-6">
            <a [href]="lien" target="_blank" rel="noopener" class="bouton bouton-primaire"
              >{{ t().projets.voirSite }}<span class="sr-only"> {{ projet.nom }}{{ t().nouvelOnglet }}</span></a
            >
          </p>
        } @else if (projet.type === 'production') {
          <p class="mt-6 max-w-prose text-sm text-discret">
            {{ projet.captures.length ? t().projet.interneCaptures : t().projet.interne }}
          </p>
        }

        <section aria-labelledby="titre-contexte" class="mt-10">
          <h2 id="titre-contexte" class="text-2xl font-semibold">{{ projet.type === 'lab' ? t().projet.environnement : t().projet.contexte }}</h2>
          <p class="mt-4 max-w-prose">{{ projet.contexte }}</p>
        </section>

        @if (projet.probleme; as probleme) {
          <section aria-labelledby="titre-probleme" class="mt-10">
            <h2 id="titre-probleme" class="text-2xl font-semibold">{{ t().projet.probleme }}</h2>
            <p class="mt-4 max-w-prose">{{ probleme }}</p>
          </section>
        }

        @if (projet.fonctionnalites.length) {
          <section aria-labelledby="titre-fonctionnalites" class="mt-10">
            <h2 id="titre-fonctionnalites" class="text-2xl font-semibold">{{ t().projet.fonctionnalites }}</h2>
            <ul class="mt-4 max-w-prose list-disc space-y-2 pl-5">
              @for (point of projet.fonctionnalites; track point) {
                <li>{{ point }}</li>
              }
            </ul>
          </section>
        }

        <section aria-labelledby="titre-realisations" class="mt-10">
          <h2 id="titre-realisations" class="text-2xl font-semibold">{{ projet.type === 'lab' ? t().projet.labRealisations : t().projet.realisations }}</h2>
          <ul class="mt-4 max-w-prose list-disc space-y-2 pl-5">
            @for (point of projet.realisations; track point) {
              <li>{{ point }}</li>
            }
          </ul>
        </section>

        @if (projet.extraits.length) {
          <section aria-labelledby="titre-extraits" class="mt-10">
            <h2 id="titre-extraits" class="text-2xl font-semibold">{{ t().projet.extraits }}</h2>
            @for (extrait of projet.extraits; track $index) {
              <figure class="mt-4">
                <figcaption class="font-medium">{{ extrait.titre }}</figcaption>
                <!-- tabindex : le bloc défile horizontalement, il doit être atteignable au clavier. -->
                <pre tabindex="0" class="mt-2 overflow-x-auto rounded-lg bg-nuit p-4 font-mono text-sm leading-relaxed text-slate-100"><code>{{ extrait.code }}</code></pre>
              </figure>
            }
          </section>
        }

        @if (projet.exploitation.length) {
          <section aria-labelledby="titre-exploitation" class="mt-10">
            <h2 id="titre-exploitation" class="text-2xl font-semibold">{{ t().projet.exploitation }}</h2>
            <ul class="mt-4 max-w-prose list-disc space-y-2 pl-5">
              @for (point of projet.exploitation; track point) {
                <li>{{ point }}</li>
              }
            </ul>
          </section>
        }

        @if (projet.architecture; as architecture) {
          <section aria-labelledby="titre-architecture" class="mt-10">
            <h2 id="titre-architecture" class="text-2xl font-semibold">{{ t().projet.architecture }}</h2>
            <app-schema-deploiement [etapes]="architecture.etapes" [note]="architecture.note" />
          </section>
        }

        <section aria-labelledby="titre-stack" class="mt-10">
          <h2 id="titre-stack" class="text-2xl font-semibold">{{ t().projets.technologies }}</h2>
          <ul class="mt-4 flex flex-wrap gap-1.5 text-sm">
            @for (techno of projet.stack; track techno) {
              <li class="rounded border border-trait px-2 py-0.5">{{ techno }}</li>
            }
          </ul>
        </section>

        @if (projet.captures.length) {
          <section aria-labelledby="titre-captures" class="mt-10">
            <h2 id="titre-captures" class="text-2xl font-semibold">{{ t().projet.captures }}</h2>
            <ul class="mt-4 grid gap-4">
              @for (capture of projet.captures; track capture.src) {
                <li>
                  <img
                    [ngSrc]="capture.src"
                    [width]="capture.largeur"
                    [height]="capture.hauteur"
                    [alt]="capture.alt"
                    class="h-auto w-full rounded border border-trait"
                  />
                </li>
              }
            </ul>
          </section>
        }
      </article>
    } @else if (ressource.statusCode() === 404) {
      <!-- Projet inconnu ou non publié : l'API répond 404, la page aussi. -->
      <app-introuvable />
    } @else if (ressource.error()) {
      <app-indisponible />
    }
  `,
})
export class PageProjet {
  readonly slug = input.required<string>();
  protected readonly ressource = projetResource(this.slug);
  protected readonly t = textes();
  // Rien pendant le chargement ; en erreur, le gabarit choisit Introuvable (404) ou Indisponible (503).
  protected readonly projet = computed(() => (this.ressource.hasValue() ? this.ressource.value() : undefined));

  constructor() {
    const titre = inject(Title);
    const apercu = apercuDePartage();
    effect(() => {
      const projet = this.projet();
      if (!projet) return;
      titre.setTitle(`${projet.nom} — Pepe Raymond Lamah`);
      apercu(`${projet.nom} — Pepe Raymond Lamah`, projet.resume, projet.captures[0]);
    });
  }
}
