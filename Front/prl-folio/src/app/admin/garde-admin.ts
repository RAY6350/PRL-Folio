import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AdminApi } from '../api/admin';
import { marquerProprietaire } from '../api/mesure-vues';

/**
 * Pages protégées : GET /api/admin/moi vérifie la session et pose le cookie XSRF-TOKEN (nécessaire aux mutations).
 * Sans session (401), ou API injoignable : page de connexion, qui ramènera ensuite à l'adresse demandée.
 */
export const gardeAdmin: CanActivateFn = async (_route, etat) => {
  const api = inject(AdminApi);
  const router = inject(Router);
  try {
    await api.moi();
    // Ce navigateur est celui du propriétaire : ses visites ne sont plus comptées (réglable au tableau de bord).
    marquerProprietaire();
    return true;
  } catch {
    return router.createUrlTree(['/admin/connexion'], { queryParams: { returnUrl: etat.url } });
  }
};
