import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { distinctUntilChanged, filter, map } from 'rxjs';

/** Compte une vue par page affichée (navigateur seulement, hors /admin). Sans cookie ; ne lève jamais d'erreur. */
export function mesurerLesVues(): void {
  if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
  inject(Router)
    .events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects.split(/[?#]/)[0]),
      // Ancres (#…), paramètres et re-clics sur la même page (onSameUrlNavigation 'reload') : pas une nouvelle vue.
      distinctUntilChanged(),
      filter((chemin) => !chemin.startsWith('/admin')),
      takeUntilDestroyed(),
    )
    .subscribe(envoyer);
}

function envoyer(chemin: string): void {
  try {
    // Blob JSON : l'API refuse text/plain (415).
    const corps = new Blob([JSON.stringify({ chemin })], { type: 'application/json' });
    if (navigator.sendBeacon?.('/api/stats/vue', corps)) return;
    fetch('/api/stats/vue', { method: 'POST', body: corps, keepalive: true }).catch(() => undefined);
  } catch {
    // La mesure ne doit jamais gêner la navigation.
  }
}
