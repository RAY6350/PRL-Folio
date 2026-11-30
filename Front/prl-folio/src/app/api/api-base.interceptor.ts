import { isPlatformServer } from '@angular/common';
import { HttpInterceptorFn, ɵHTTP_ROOT_INTERCEPTOR_FNS } from '@angular/common/http';
import { inject, PLATFORM_ID, Provider } from '@angular/core';
import { timeout } from 'rxjs';

/**
 * Côté serveur seulement : envoie les appels /api/... directement à l'API par le réseau interne
 * (API_INTERNE_URL) et abandonne après 5 s, pour qu'une API lente ne bloque pas le rendu.
 * Côté navigateur : rien ne change, le navigateur appelle /api/... sur le même domaine.
 */
export const apiBaseInterceptor: HttpInterceptorFn = (req, next) => {
  if (!isPlatformServer(inject(PLATFORM_ID)) || !req.url.startsWith('/api/')) {
    return next(req);
  }
  // Lu via globalThis : le paquet du navigateur ne doit jamais citer `process`.
  const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env;
  const base = env?.['API_INTERNE_URL'] ?? 'http://localhost:8080';
  return next(req.clone({ url: base + req.url })).pipe(timeout(5000));
};

/**
 * Enregistrement côté serveur (app.config.server.ts). Un intercepteur de `withInterceptors` passerait AVANT
 * le cache de transfert HTTP, qui rangerait alors la réponse sous l'URL interne (http://api:8080/api/...) :
 * le navigateur, qui cherche /api/..., la raterait et referait l'appel après l'hydratation.
 * En intercepteur racine, déclaré avant provideServerRendering(), l'ordre devient :
 * cache de transfert (clé /api/...) → réécriture vers l'API interne → URL relatives de platform-server.
 */
// ponytail: API privée d'Angular (ɵ), valable pour Angular 22.x ; le test « clé du cache de transfert » échoue si une mise à jour la casse.
export const apiBaseInterceptorServeur: Provider = {
  provide: ɵHTTP_ROOT_INTERCEPTOR_FNS,
  useValue: apiBaseInterceptor,
  multi: true,
};
