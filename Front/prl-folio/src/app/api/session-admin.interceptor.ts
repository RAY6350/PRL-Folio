import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

/** Appels qui gèrent eux-mêmes le 401 : la garde (moi) et le formulaire de connexion. */
const EXCLUS = ['/api/admin/moi', '/api/admin/connexion'];

/**
 * Session expirée pendant l'édition : un 401 d'une route /api/admin/** ramène à la connexion, qui renverra
 * ensuite à la page en cours. L'erreur est quand même propagée (l'appelant arrête son traitement).
 */
export const sessionAdminInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  return next(req).pipe(
    catchError((e: unknown) => {
      if (
        e instanceof HttpErrorResponse &&
        e.status === 401 &&
        req.url.startsWith('/api/admin/') &&
        !EXCLUS.includes(req.url) &&
        !router.url.startsWith('/admin/connexion')
      ) {
        void router.navigate(['/admin/connexion'], { queryParams: { returnUrl: router.url } });
      }
      return throwError(() => e);
    }),
  );
};
