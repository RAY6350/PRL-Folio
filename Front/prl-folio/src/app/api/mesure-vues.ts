import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { distinctUntilChanged, filter, map } from 'rxjs';

interface Vue {
  chemin: string;
  /** Première page du chargement du site : seule elle porte la provenance. */
  entree?: true;
  /** Lien de suivi : /?ref=linkedin. */
  ref?: string;
  /** Site d'où vient le visiteur (nom seulement, sans chemin ni paramètres). */
  referent?: string;
}

const cheminDe = (url: string) => url.split(/[?#]/)[0];

/**
 * Compte une vue par page affichée (navigateur seulement, hors /admin). Sans cookie ; ne lève jamais d'erreur.
 * La première page du chargement ajoute sa provenance : le lien de suivi (?ref=) et le site référent.
 */
export function mesurerLesVues(): void {
  if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
  let premiere = true;
  inject(Router)
    .events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
      // Ancres (#…), paramètres et re-clics sur la même page (onSameUrlNavigation 'reload') : pas une nouvelle vue.
      distinctUntilChanged((a, b) => cheminDe(a) === cheminDe(b)),
      filter((url) => !cheminDe(url).startsWith('/admin')),
      takeUntilDestroyed(),
    )
    .subscribe((url) => {
      envoyer({ chemin: cheminDe(url), ...(premiere ? entree(url) : {}) });
      premiere = false;
    });
}

function entree(url: string): Partial<Vue> {
  try {
    const ref = new URLSearchParams(url.split('?')[1]?.split('#')[0]).get('ref');
    const hote = document.referrer ? new URL(document.referrer).hostname : '';
    // Un clic interne ou un rechargement a pour référent le site lui-même : pas une provenance.
    const referent = hote && hote !== location.hostname ? hote : null;
    return { entree: true, ...(ref ? { ref } : {}), ...(referent ? { referent } : {}) };
  } catch {
    return { entree: true };
  }
}

function envoyer(vue: Vue): void {
  try {
    // Blob JSON : l'API refuse text/plain (415).
    const corps = new Blob([JSON.stringify(vue)], { type: 'application/json' });
    if (navigator.sendBeacon?.('/api/stats/vue', corps)) return;
    fetch('/api/stats/vue', { method: 'POST', body: corps, keepalive: true }).catch(() => undefined);
  } catch {
    // La mesure ne doit jamais gêner la navigation.
  }
}
