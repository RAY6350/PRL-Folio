import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { gardeAdmin } from './garde-admin';

describe('gardeAdmin', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  const garder = () =>
    TestBed.runInInjectionContext(() =>
      gardeAdmin({} as ActivatedRouteSnapshot, { url: '/admin/projets' } as RouterStateSnapshot),
    ) as Promise<boolean | UrlTree>;

  it('garde : 401 sur /api/admin/moi → redirection /admin/connexion', async () => {
    const resultat = garder();
    http.expectOne('/api/admin/moi').flush({ erreur: 'Authentification requise.' }, { status: 401, statusText: 'Unauthorized' });
    const arbre = await resultat;
    expect(TestBed.inject(Router).serializeUrl(arbre as UrlTree)).toBe('/admin/connexion?returnUrl=%2Fadmin%2Fprojets');
  });

  it('garde : session valide → accès', async () => {
    const resultat = garder();
    http.expectOne('/api/admin/moi').flush({ email: 'admin@exemple.gn' });
    expect(await resultat).toBe(true);
  });
});
