import { isPlatformBrowser } from '@angular/common';
import { DestroyRef, inject, PLATFORM_ID } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { distinctUntilChanged, filter, map } from 'rxjs';

interface Vue {
  chemin?: string;
  /** Signe d'intérêt : « courriel », « linkedin », « site », « pdf », « cv ». */
  action?: string;
  /** Première page comptée du chargement : seule elle porte la provenance. */
  entree?: true;
  /** Lien de suivi : /?ref=linkedin. */
  ref?: string;
  /** Site d'où vient le visiteur (nom seulement, sans chemin ni paramètres). */
  referent?: string;
}

/** Une page ne compte qu'après ce temps d'affilée à l'écran (ni page traversée, ni onglet en arrière-plan). */
export const DELAI_LECTURE_MS = 5000;

/** « 1 » dans ce navigateur : c'est le propriétaire du site, on ne compte rien. */
const CLE_MOI = 'prl-moi';

export function moiExclu(): boolean {
  try {
    return localStorage.getItem(CLE_MOI) === '1';
  } catch {
    return false;
  }
}

/** Ce navigateur s'est déjà connecté à l'administration : sert seulement à lui montrer le raccourci « Admin ». */
export function estProprietaire(): boolean {
  try {
    return localStorage.getItem(CLE_MOI) !== null;
  } catch {
    return false;
  }
}

export function exclureMoi(oui: boolean): void {
  try {
    localStorage.setItem(CLE_MOI, oui ? '1' : '0');
  } catch {
    // Stockage refusé par le navigateur : le réglage ne peut pas être retenu.
  }
}

/** À la première connexion à l'administration : ce navigateur est exclu, sauf si le réglage a déjà été choisi. */
export function marquerProprietaire(): void {
  try {
    if (localStorage.getItem(CLE_MOI) === null) exclureMoi(true);
  } catch {
    // Idem.
  }
}

const cheminDe = (url: string) => url.split(/[?#]/)[0];

/**
 * Compte une vue par page réellement lue et les signes d'intérêt (navigateur seulement, hors /admin, hors
 * propriétaire). Sans cookie ; ne lève jamais d'erreur.
 */
export function mesurerLesVues(): void {
  if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
  let provenance: Partial<Vue> | null = null;
  let premiere = true;
  let enAttente: string | null = null;
  let minuterie: ReturnType<typeof setTimeout> | undefined;

  const compterLaPage = () => {
    clearTimeout(minuterie);
    if (enAttente === null) return;
    if (!moiExclu()) envoyer({ chemin: enAttente, ...(premiere ? provenance : {}) });
    premiere = false;
    enAttente = null;
  };
  // (Re)lance l'attente : au changement de page, et quand l'onglet revient à l'écran.
  const attendre = () => {
    clearTimeout(minuterie);
    if (enAttente === null || document.visibilityState !== 'visible') return;
    minuterie = setTimeout(compterLaPage, DELAI_LECTURE_MS);
  };
  const clic = (e: Event) => {
    const action = actionDe(e.target);
    if (!action || moiExclu() || location.pathname.startsWith('/admin')) return;
    // Un geste prouve que la page est lue : elle compte tout de suite, avec sa provenance.
    compterLaPage();
    envoyer({ action });
  };
  document.addEventListener('visibilitychange', attendre);
  document.addEventListener('click', clic, true);
  inject(DestroyRef).onDestroy(() => {
    clearTimeout(minuterie);
    document.removeEventListener('visibilitychange', attendre);
    document.removeEventListener('click', clic, true);
  });

  inject(Router)
    .events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
      // Ancres (#…), paramètres et re-clics sur la même page (onSameUrlNavigation 'reload') : pas une nouvelle vue.
      distinctUntilChanged((a, b) => cheminDe(a) === cheminDe(b)),
      takeUntilDestroyed(),
    )
    .subscribe((url) => {
      provenance ??= entree(url);
      enAttente = cheminDe(url).startsWith('/admin') ? null : cheminDe(url);
      attendre();
    });
}

/** Élément marqué data-mesure, sinon lien e-mail ou LinkedIn reconnu à son adresse. */
function actionDe(cible: EventTarget | null): string | null {
  const element = cible instanceof Element ? cible.closest<HTMLElement>('a[href], [data-mesure]') : null;
  if (!element) return null;
  const href = element.getAttribute('href') ?? '';
  if (element.dataset['mesure']) return element.dataset['mesure'];
  if (href.startsWith('mailto:')) return 'courriel';
  if (/^\/api\/cv(\/|$)/.test(href)) return 'cv';
  return /^https?:\/\/([a-z]+\.)?linkedin\.com\//i.test(href) ? 'linkedin' : null;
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
