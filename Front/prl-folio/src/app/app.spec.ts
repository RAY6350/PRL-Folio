import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { servir } from './api/fixtures.spec-utils';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([{ path: '**', children: [] }]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('rend une zone principale ciblable par le lien d\'évitement', async () => {
    const racine = await servir(TestBed.createComponent(App));
    expect(racine.querySelector('main#contenu')).not.toBeNull();
  });

  it('en-tête et pied partagent un seul appel au profil', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/api/public/profil');
  });

  it("sous /admin : ni en-tête ni pied publics (ni appel au profil), la zone principale reste", async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/admin');
    const racine = await servir(fixture);
    expect(racine.querySelector('main#contenu')).not.toBeNull();
    expect(racine.querySelector('app-entete')).toBeNull();
    expect(racine.querySelector('app-pied')).toBeNull();
    TestBed.inject(HttpTestingController).expectNone('/api/public/profil');
  });

  it("pied : nom, ville et contacts reçus de l'API, sans numéro de téléphone", async () => {
    const pied = (await servir(TestBed.createComponent(App))).querySelector('footer')!;
    expect(pied.textContent).toContain('Pepe Raymond Lamah');
    expect(pied.textContent).toContain('Conakry, Guinée');
    expect(pied.querySelector('a[href="mailto:raymondlamah@gmail.com"]')).not.toBeNull();
    expect(pied.innerHTML).not.toMatch(/\+224|626\s?33/);
  });
});
