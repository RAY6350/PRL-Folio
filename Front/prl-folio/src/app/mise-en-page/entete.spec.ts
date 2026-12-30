import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { servir } from '../api/fixtures.spec-utils';
import { Entete } from './entete';

describe('Entete', () => {
  let racine: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [Entete],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    racine = await servir(TestBed.createComponent(Entete));
  });

  it('le premier lien est le lien d\'évitement vers #contenu', () => {
    const premier = racine.querySelector('a');
    expect(premier?.getAttribute('href')).toMatch(/#contenu$/);
    expect(premier?.textContent?.trim()).toBe('Aller au contenu');
  });

  it('bouton CV : href = /api/cv', () => {
    const cv = racine.querySelector('a[download]');
    expect(cv?.getAttribute('href')).toBe('/api/cv');
  });

  it('le nom vient de /api/public/profil', () => {
    expect(racine.querySelector('header a[href="/"]')?.textContent).toContain('Pepe Raymond Lamah');
  });

  it('raccourci « Admin » : absent pour un visiteur, présent sur un appareil déjà connecté', async () => {
    expect(racine.querySelector('a[href="/admin"]')).toBeNull();
    localStorage.setItem('prl-moi', '1');
    const fixture = TestBed.createComponent(Entete);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('nav a[href="/admin"]')?.textContent?.trim()).toBe('Admin');
    localStorage.removeItem('prl-moi');
  });

  it('pas de boîte autour de l’en-tête, sinon « sticky » ne le retient pas en haut', () => {
    expect(racine.classList).toContain('contents');
  });

  it('propose les ancres de navigation, dans l’ordre de la page', () => {
    const liens = Array.from(racine.querySelectorAll('nav a')).map((a) => a.getAttribute('href'));
    expect(liens).toEqual(['/#a-propos', '/#domaines', '/#parcours', '/#projets', '/#labs', '/#formation', '/#contact']);
  });

  it("le lien d'évitement est le premier enfant de <header> (dans un repère)", () => {
    const premier = racine.querySelector('header > :first-child');
    expect(premier?.textContent?.trim()).toBe('Aller au contenu');
  });

  it("l'ordre du DOM suit l'ordre visuel : évitement, nom, navigation, CV", () => {
    const liens = Array.from(racine.querySelectorAll('header a')).map((a) => a.getAttribute('href'));
    expect(liens).toEqual(['/#contenu', '/', '/#a-propos', '/#domaines', '/#parcours', '/#projets', '/#labs', '/#formation', '/#contact', '/en', '/api/cv']);
    expect(racine.querySelector('header')?.innerHTML).not.toMatch(/\border-/);
  });

  it('menu mobile : le bouton ouvre et ferme la navigation (aria-expanded)', async () => {
    const bouton = racine.querySelector<HTMLButtonElement>('button[aria-controls="navigation-principale"]')!;
    const nav = racine.querySelector('#navigation-principale')!;
    expect(bouton.getAttribute('aria-expanded')).toBe('false');
    expect(nav.classList).toContain('hidden');
    bouton.click();
    await TestBed.inject(ApplicationRef).whenStable();
    expect(bouton.getAttribute('aria-expanded')).toBe('true');
    expect(nav.classList).not.toContain('hidden');
  });

  it('thème jour / nuit : le bouton bascule, mémorise et pose data-theme sur <html>', async () => {
    const bouton = Array.from(racine.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.includes('Thème nuit'))!;
    const avant = bouton.getAttribute('aria-pressed');
    bouton.click();
    await TestBed.inject(ApplicationRef).whenStable();
    const apres = bouton.getAttribute('aria-pressed');
    expect(apres).not.toBe(avant);
    expect(document.documentElement.dataset['theme']).toBe(apres === 'true' ? 'sombre' : 'clair');
    expect(localStorage.getItem('theme')).toBe(document.documentElement.dataset['theme']);
    bouton.click();
    localStorage.removeItem('theme');
  });
});

