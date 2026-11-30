import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TimeoutError } from 'rxjs';
import { apiBaseInterceptor } from './api-base.interceptor';

function configurer(plateforme: 'server' | 'browser') {
  TestBed.configureTestingModule({
    providers: [
      { provide: PLATFORM_ID, useValue: plateforme },
      provideHttpClient(withInterceptors([apiBaseInterceptor])),
      provideHttpClientTesting(),
    ],
  });
  return { http: TestBed.inject(HttpClient), controleur: TestBed.inject(HttpTestingController) };
}

describe('apiBaseInterceptor', () => {
  beforeEach(() => vi.stubEnv('API_INTERNE_URL', 'http://api:8080'));
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it('réécrit /api/... vers API_INTERNE_URL côté serveur', () => {
    const { http, controleur } = configurer('server');
    http.get('/api/public/profil').subscribe();
    controleur.expectOne('http://api:8080/api/public/profil').flush({});
    controleur.verify();
  });

  it('ne touche pas aux URL côté navigateur', () => {
    const { http, controleur } = configurer('browser');
    http.get('/api/public/profil').subscribe();
    controleur.expectOne('/api/public/profil').flush({});
    controleur.verify();
  });

  it('abandonne après 5 s côté serveur', () => {
    vi.useFakeTimers();
    const { http } = configurer('server');
    let erreur: unknown;
    http.get('/api/public/profil').subscribe({ error: (e) => (erreur = e) });

    vi.advanceTimersByTime(4999);
    expect(erreur).toBeUndefined();
    vi.advanceTimersByTime(1);
    expect(erreur).toBeInstanceOf(TimeoutError);
  });
});
