import { Component, DestroyRef, inject, signal } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AdminApi } from '../api/admin';

/** Pages d'administration : jamais indexées. La consigne est retirée en quittant la page (le site public reste indexable). */
export function pasDIndexation(): void {
  const meta = inject(Meta);
  meta.updateTag({ name: 'robots', content: 'noindex' });
  inject(DestroyRef).onDestroy(() => meta.removeTag('name="robots"'));
}

/** Cadre des pages protégées : barre d'administration (sans l'en-tête ni le pied publics), puis la page. */
@Component({
  selector: 'app-cadre-admin',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="border-b border-trait bg-surface">
      <a
        [routerLink]="[]"
        fragment="contenu-admin"
        class="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-10 focus:rounded focus:bg-surface focus:px-3 focus:py-2 focus:font-medium focus:text-accent"
        >Aller au contenu</a
      >
      <div class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-4 sm:px-6">
        <p class="w-full text-lg font-semibold leading-tight tracking-tight">Administration — Pepe Raymond Lamah</p>
        <nav aria-label="Administration" class="flex-1">
          <ul class="flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem]">
            @for (lien of liens; track lien.chemin) {
              <li>
                <a
                  [routerLink]="lien.chemin"
                  routerLinkActive
                  [routerLinkActiveOptions]="{ exact: lien.chemin === '/admin' }"
                  ariaCurrentWhenActive="page"
                  class="text-discret underline-offset-4 hover:text-encre hover:underline aria-[current=page]:font-semibold aria-[current=page]:text-encre aria-[current=page]:underline"
                  >{{ lien.libelle }}</a
                >
              </li>
            }
          </ul>
        </nav>
        <div class="flex items-center gap-4 text-sm">
          <a routerLink="/" class="text-accent underline underline-offset-4">Voir le site</a>
          <button type="button" (click)="deconnecter()" class="rounded border border-accent px-3 py-1.5 font-medium text-accent">
            Se déconnecter
          </button>
        </div>
      </div>
      <p aria-live="polite" class="mx-auto max-w-5xl px-4 text-sm font-medium text-erreur empty:hidden sm:px-6">{{ erreur() }}</p>
    </div>
    <div id="contenu-admin" tabindex="-1" class="mx-auto max-w-5xl px-4 py-10 outline-none sm:px-6"><router-outlet /></div>
  `,
})
export class CadreAdmin {
  private readonly api = inject(AdminApi);
  private readonly router = inject(Router);
  protected readonly erreur = signal('');
  protected readonly liens = [
    { chemin: '/admin', libelle: 'Tableau de bord' },
    { chemin: '/admin/profil', libelle: 'Profil' },
    { chemin: '/admin/domaines', libelle: 'Domaines' },
    { chemin: '/admin/projets', libelle: 'Projets' },
    { chemin: '/admin/parcours', libelle: 'Parcours' },
    { chemin: '/admin/messages', libelle: 'Messages' },
    { chemin: '/admin/fichiers', libelle: 'Fichiers' },
  ];

  constructor() {
    pasDIndexation();
  }

  protected async deconnecter() {
    this.erreur.set('');
    try {
      await this.api.deconnexion();
    } catch {
      // Session toujours ouverte : le dire plutôt que de faire croire à une déconnexion.
      this.erreur.set("La déconnexion n'a pas abouti. Réessayez.");
      return;
    }
    await this.router.navigateByUrl('/admin/connexion');
  }
}
