import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors, withXsrfConfiguration } from '@angular/common/http';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling, withRouterConfig } from '@angular/router';

import { routes } from './app.routes';
import { sessionAdminInterceptor } from './api/session-admin.interceptor';
import { provideClientHydration, withHttpTransferCacheOptions } from '@angular/platform-browser';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Ancres de l'en-tête (routerLink + fragment) : défilement et focus sur la cible.
    // onSameUrlNavigation 'reload' : re-cliquer la même ancre fait de nouveau défiler (composants réutilisés, pas recréés).
    provideRouter(
      routes,
      withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' }),
      withComponentInputBinding(),
      withRouterConfig({ onSameUrlNavigation: 'reload' }),
    ),
    // Côté serveur, les appels /api/... sont réécrits vers l'API interne : voir app.config.server.ts.
    provideHttpClient(
      withFetch(),
      withXsrfConfiguration({ cookieName: 'XSRF-TOKEN', headerName: 'X-XSRF-TOKEN' }),
      // Session admin expirée (401) → page de connexion.
      withInterceptors([sessionAdminInterceptor]),
    ),
    // includeNonCacheableRequests : l'API répond « Cache-Control: no-store » (défaut de Spring Security), ce qui
    // exclurait son contenu du cache de transfert. Le rendu serveur n'envoie ni cookie ni session à l'API
    // (l'administration est rendue dans le navigateur) : ces réponses sont publiques.
    provideClientHydration(withHttpTransferCacheOptions({ includeNonCacheableRequests: true })),
  ],
};
