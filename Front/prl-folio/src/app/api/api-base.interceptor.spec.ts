import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PLATFORM_ID, TransferState } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TimeoutError } from 'rxjs';
import { apiBaseInterceptor } from './api-base.interceptor';
import { config } from '../app.config.server';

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

// Régression : avec la vraie configuration serveur, le cache de transfert doit ranger la réponse sous l'URL
// relative /api/... (celle que le navigateur cherchera), alors que la requête sortante vise l'API interne.
// Le passage complet serveur → navigateur n'est pas faisable ici ; on vérifie séparément les deux faits.
// L'URL « u » de l'entrée est celle qui sert à calculer la clé (makeCacheKey), donc elle suffit à prouver la clé.
describe('apiBaseInterceptor dans la configuration serveur', () => {
  const global = globalThis as { ngServerMode?: boolean };
  beforeEach(() => {
    vi.stubEnv('API_INTERNE_URL', 'http://api:8080');
    global.ngServerMode = true; // le cache de transfert n'enregistre qu'en mode serveur
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    delete global.ngServerMode;
  });

  it("clé du cache de transfert : URL relative, requête vers l'API interne", () => {
    TestBed.configureTestingModule({
      providers: [...config.providers, provideHttpClientTesting(), { provide: PLATFORM_ID, useValue: 'server' }],
    });
    TestBed.inject(HttpClient).get('/api/public/profil').subscribe();
    TestBed.inject(HttpTestingController).expectOne('http://api:8080/api/public/profil').flush({ nom: 'x' });

    const entrees = Object.values(JSON.parse(TestBed.inject(TransferState).toJson()) as Record<string, { u: string }>);
    expect(entrees.map((e) => e.u)).toEqual(['/api/public/profil']);
  });

  // Spring Security pose « Cache-Control: no-cache, no-store » sur toute réponse : sans cette option, le cache
  // de transfert ignorerait le contenu public et le navigateur referait chaque appel après l'hydratation.
  it('range aussi les réponses marquées no-store (en-têtes par défaut de Spring Security)', () => {
    TestBed.configureTestingModule({
      providers: [...config.providers, provideHttpClientTesting(), { provide: PLATFORM_ID, useValue: 'server' }],
    });
    TestBed.inject(HttpClient).get('/api/public/profil').subscribe();
    TestBed.inject(HttpTestingController)
      .expectOne('http://api:8080/api/public/profil')
      .flush({ nom: 'x' }, { headers: { 'Cache-Control': 'no-cache, no-store, max-age=0, must-revalidate' } });

    expect(TestBed.inject(TransferState).isEmpty).toBe(false);
  });
});
