import { isPlatformServer } from '@angular/common';
import { HttpInterceptorFn } from '@angular/common/http';
import { inject, PLATFORM_ID } from '@angular/core';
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
