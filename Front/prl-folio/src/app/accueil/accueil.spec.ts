import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PROFIL } from '../data/profil';
import { PROJETS } from '../data/projets';
import { Accueil, DESCRIPTION_ACCUEIL } from './accueil';

describe('Accueil', () => {
  let racine: HTMLElement;

  beforeEach(async () => {
    // Une page projet a pu changer la description : l'accueil doit la remettre.
    document.querySelector('meta[name="description"]')?.remove();
    const autre = document.createElement('meta');
    autre.name = 'description';
    autre.content = "Description d'un projet";
    document.head.appendChild(autre);
    TestBed.configureTestingModule({ imports: [Accueil], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Accueil);
    await fixture.whenStable();
    racine = fixture.nativeElement as HTMLElement;
  });

  const carte = (slug: string) =>
    Array.from(racine.querySelectorAll('app-carte-projet')).find((c) => c.querySelector(`a[href="/projets/${slug}"]`));

  it('le h1 est le nom et le titre de poste est visible', () => {
    expect(racine.querySelector('h1')?.textContent).toContain('Pepe Raymond Lamah');
    expect(racine.textContent).toContain('orientation DevOps');
  });

  it('le hero propose CV, email et LinkedIn', () => {
    const hero = racine.querySelector('app-hero')!;
    expect(hero.querySelector(`a[download][href="${PROFIL.cv}"]`)).not.toBeNull();
    expect(hero.querySelector('a[href="mailto:raymondlamah@gmail.com"]')).not.toBeNull();
    expect(hero.querySelector(`a[href="${PROFIL.linkedin}"]`)).not.toBeNull();
  });

  it('affiche une carte par projet, chacune vers /projets/<slug>', () => {
    expect(racine.querySelectorAll('app-carte-projet').length).toBe(6);
    PROJETS.forEach((p) => expect(carte(p.slug)).toBeDefined());
  });

  it('Gestion RH et les labs n\'ont pas de lien « Voir le site »', () => {
    const sansLien = PROJETS.filter((p) => p.lien === null);
    expect(sansLien.map((p) => p.slug)).toContain('gestion-rh');
    sansLien.forEach((p) => expect(carte(p.slug)?.querySelector('a[href^="https://"]')).toBeNull());
    expect(carte('aga')?.querySelector('a[href="https://aga-plus.com"]')).not.toBeNull();
  });

  it('le texte rendu ne contient aucun numéro de téléphone', () => {
    expect(racine.textContent).not.toMatch(/\+224|626\s?33/);
    expect(racine.innerHTML).not.toMatch(/\+224|626\s?33/);
  });

  it('les liens externes s\'ouvrent dans un nouvel onglet en sécurité', () => {
    const externes = racine.querySelectorAll('a[target="_blank"]');
    expect(externes.length).toBeGreaterThan(0);
    externes.forEach((a) => expect(a.getAttribute('rel')).toContain('noopener'));
  });

  it('chaque section ciblée par une ancre reçoit le focus (tabindex -1)', () => {
    ['domaines', 'projets', 'parcours', 'ce-site', 'contact'].forEach((id) =>
      expect(racine.querySelector(`section#${id}`)?.getAttribute('tabindex')).toBe('-1'),
    );
  });

  it('le parcours ne présente aucune formation comme une certification', () => {
    const titres = Array.from(racine.querySelectorAll('#parcours h3')).map((h) => h.textContent?.trim());
    expect(titres).toEqual(['Expériences', 'Formations', 'Formations complémentaires']);
  });

  it('les groupes de projets ont un intertitre visible, les cartes un h4', () => {
    const titres = Array.from(racine.querySelectorAll('#projets h3')).map((h) => h.textContent?.trim());
    expect(titres).toEqual(['En production', 'Labs']);
    expect(racine.querySelectorAll('#projets app-carte-projet h4').length).toBe(6);
  });

  it('les liens de contact ont un texte compréhensible hors contexte', () => {
    const contact = racine.querySelector('#contact')!;
    expect(contact.querySelector(`a[href="${PROFIL.linkedin}"]`)?.textContent?.trim()).toBe('Profil LinkedIn (nouvel onglet)');
    expect(contact.querySelector(`a[href="${PROFIL.cv}"]`)?.textContent?.trim()).toBe('Télécharger le CV (PDF)');
  });

  it('remet la description par défaut (après une page projet)', () => {
    const description = document.querySelector('meta[name="description"]')?.getAttribute('content');
    expect(description).toBe(DESCRIPTION_ACCUEIL);
  });

  it('« Ce site » : nginx reçoit le HTTPS et transmet au conteneur ; GHCR est tiré par docker compose pull', () => {
    const ceSite = racine.querySelector('#ce-site')!;
    expect(ceSite.textContent).toContain('reçoit le trafic HTTPS et le transmet au conteneur');
    expect(ceSite.querySelector('svg')?.textContent).toContain('docker compose pull');
  });

  it('le schéma « Ce site » a un titre accessible', () => {
    const svg = racine.querySelector('#ce-site svg[role="img"]');
    expect(svg?.querySelector('title')?.textContent).toContain('GitHub Actions');
  });
});
