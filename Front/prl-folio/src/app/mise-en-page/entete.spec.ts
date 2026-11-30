import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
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

  it('propose les 4 ancres de navigation', () => {
    const liens = Array.from(racine.querySelectorAll('nav a')).map((a) => a.getAttribute('href'));
    expect(liens).toEqual(['/#domaines', '/#projets', '/#parcours', '/#contact']);
  });

  it("le lien d'évitement est le premier enfant de <header> (dans un repère)", () => {
    const premier = racine.querySelector('header > :first-child');
    expect(premier?.textContent?.trim()).toBe('Aller au contenu');
  });

  it("l'ordre du DOM suit l'ordre visuel : évitement, nom, navigation, CV", () => {
    const liens = Array.from(racine.querySelectorAll('header a')).map((a) => a.getAttribute('href'));
    expect(liens).toEqual(['/#contenu', '/', '/#domaines', '/#projets', '/#parcours', '/#contact', '/api/cv']);
    expect(racine.querySelector('header')?.innerHTML).not.toMatch(/\border-/);
  });
});
