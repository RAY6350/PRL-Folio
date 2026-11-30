import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { sessionAdminInterceptor } from './session-admin.interceptor';

describe('sessionAdminInterceptor', () => {
  let http: HttpClient;
  let controleur: HttpTestingController;
  let naviguer: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([sessionAdminInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    controleur = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'url', 'get').mockReturnValue('/admin/projets/3');
    naviguer = vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  const repondre401 = (url: string, methode = 'GET') => {
    let erreur: unknown;
    (methode === 'GET' ? http.get(url) : http.post(url, {})).subscribe({ error: (e) => (erreur = e) });
    controleur.expectOne(url).flush({ erreur: 'Authentification requise.' }, { status: 401, statusText: 'Unauthorized' });
    return erreur;
  };

  it('401 sur /api/admin/* → /admin/connexion?returnUrl=<page en cours>, erreur propagée', () => {
    expect(repondre401('/api/admin/projets')).toBeTruthy();
    expect(naviguer).toHaveBeenCalledWith(['/admin/connexion'], { queryParams: { returnUrl: '/admin/projets/3' } });
  });

  it('401 sur moi, connexion ou hors administration → aucune redirection', () => {
    repondre401('/api/admin/moi');
    repondre401('/api/admin/connexion', 'POST');
    repondre401('/api/public/profil');
    expect(naviguer).not.toHaveBeenCalled();
  });

  it('autres erreurs (403, 500) → aucune redirection', () => {
    http.get('/api/admin/profil').subscribe({ error: () => undefined });
    controleur.expectOne('/api/admin/profil').flush(null, { status: 403, statusText: 'Forbidden' });
    expect(naviguer).not.toHaveBeenCalled();
  });
});
