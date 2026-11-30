import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PROFIL } from '../data/profil';
import { Entete } from './entete';

describe('Entete', () => {
  let racine: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [Entete], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Entete);
    await fixture.whenStable();
    racine = fixture.nativeElement as HTMLElement;
  });

  it('le premier lien est le lien d\'évitement vers #contenu', () => {
    const premier = racine.querySelector('a');
    expect(premier?.getAttribute('href')).toMatch(/#contenu$/);
    expect(premier?.textContent?.trim()).toBe('Aller au contenu');
  });

  it('le bouton CV télécharge le PDF', () => {
    const cv = racine.querySelector('a[download]');
    expect(cv?.getAttribute('href')).toBe(PROFIL.cv);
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
    expect(liens).toEqual(['/#contenu', '/', '/#domaines', '/#projets', '/#parcours', '/#contact', PROFIL.cv]);
    expect(racine.querySelector('header')?.innerHTML).not.toMatch(/\border-/);
  });
});
