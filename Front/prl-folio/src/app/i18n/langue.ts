import { Location } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RoutesRecognized } from '@angular/router';
import { filter, map } from 'rxjs';

export type Langue = 'fr' | 'en';

/** Version anglaise : adresses sous /en (/en, /en/projects/<slug>) ; tout le reste est en français. */
export const langueDe = (url: string): Langue => (/^\/en(?:[/?#]|$)/.test(url) ? 'en' : 'fr');

/**
 * Adresse de la même page dans l'autre langue (accueil ↔ /en, /projets/x ↔ /en/projects/x),
 * ou null pour une page sans équivalent : on renvoie alors à l'accueil de l'autre langue.
 */
export function equivalent(url: string): { fr: string; en: string } | null {
  const chemin = url.split(/[?#]/)[0];
  if (chemin === '/' || chemin === '' || chemin === '/en') return { fr: '/', en: '/en' };
  if (chemin === '/cv' || chemin === '/en/cv') return { fr: '/cv', en: '/en/cv' };
  if (chemin === '/cv/devops' || chemin === '/en/cv/devops') return { fr: '/cv/devops', en: '/en/cv/devops' };
  const projet = /^\/(?:projets|en\/projects)\/([^/]+)$/.exec(chemin);
  return projet ? { fr: `/projets/${projet[1]}`, en: `/en/projects/${projet[1]}` } : null;
}

/** Langue et adresse de la page affichée. Lues dans l'adresse dès le rendu serveur, puis à chaque navigation. */
@Injectable({ providedIn: 'root' })
export class LangueCourante {
  private readonly navigation = inject(Router).events.pipe(
    filter((e) => e instanceof RoutesRecognized),
    map((e) => e.urlAfterRedirects),
  );
  readonly url = toSignal(this.navigation, { initialValue: inject(Location).path() || '/' });
  readonly actuelle = toSignal(this.navigation.pipe(map(langueDe)), { initialValue: langueDe(this.url()) });
}
