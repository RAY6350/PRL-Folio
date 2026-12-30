import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, RESPONSE_INIT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Meta } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { API, ErreurApi, ID_PHOTO, PROFIL, PROJETS, servir } from '../api/fixtures.spec-utils';
import { Accueil } from './accueil';

const DESCRIPTION_ACCUEIL =
  'Administrateur Systèmes et Réseaux orienté DevOps : réseau FAI (cœur MikroTik, liaisons radio Ubiquiti), '
  + 'Linux, Windows Server, Docker et sites en production.';

function configurer(reponse: ResponseInit | null = null) {
  TestBed.configureTestingModule({
    imports: [Accueil],
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), { provide: RESPONSE_INIT, useValue: reponse }],
  });
  return TestBed.createComponent(Accueil);
}

describe('Accueil', () => {
  let racine: HTMLElement;

  beforeEach(async () => {
    // Une page projet a pu changer la description : l'accueil doit la remettre.
    document.querySelector('meta[name="description"]')?.remove();
    const autre = document.createElement('meta');
    autre.name = 'description';
    autre.content = "Description d'un projet";
    document.head.appendChild(autre);
    racine = await servir(configurer());
  });

  const carte = (slug: string) =>
    Array.from(racine.querySelectorAll('app-carte-projet')).find((c) => c.querySelector(`a[href="/projets/${slug}"]`));

  it('le h1 est le nom reçu de /api/public/profil et le titre de poste est visible', () => {
    expect(racine.querySelector('h1')?.textContent).toContain('Pepe Raymond Lamah');
    expect(racine.textContent).toContain('orientation DevOps');
  });

  it('le hero propose CV (/api/cv), email et LinkedIn, et la photo servie par l\'API', () => {
    const hero = racine.querySelector('app-hero')!;
    expect(hero.querySelector('a[download][href="/api/cv"]')).not.toBeNull();
    expect(hero.querySelector('a[href="mailto:raymondlamah@gmail.com"]')).not.toBeNull();
    expect(hero.querySelector(`a[href="${PROFIL.linkedin}"]`)).not.toBeNull();
    expect(hero.querySelector('img')?.getAttribute('src')).toBe(`/api/fichiers/${ID_PHOTO}`);
  });

  it('le hero propose le CV en ligne (versions Réseaux et DevOps)', () => {
    const hero = racine.querySelector('app-hero')!;
    expect(hero.querySelector('a[href="/cv"]')?.textContent?.trim()).toBe('CV Réseaux');
    expect(hero.querySelector('a[href="/cv/devops"]')?.textContent?.trim()).toBe('CV DevOps');
    // Pas de bande de chiffres sous le profil.
    expect(hero.querySelector('dl')).toBeNull();
  });

  it('le hero ne montre que les outils pratiqués', () => {
    const hero = racine.querySelector('app-hero')!.textContent ?? '';
    expect(hero).toContain('LibreNMS');
    expect(hero).toContain('Monitoror');
    expect(hero).not.toContain('Grafana');
    expect(hero).not.toContain('Prometheus');
  });

  const noms = (selecteur: string) => Array.from(racine.querySelectorAll(selecteur)).map((e) => e.textContent?.trim());

  it('une carte par projet reçu : la production dans Projets, les labs à part', () => {
    expect(racine.querySelectorAll('app-carte-projet').length).toBe(PROJETS.length);
    PROJETS.forEach((p) => expect(carte(p.slug)).toBeDefined());
    expect(noms('#projets app-carte-projet h3')).toEqual(['AGA', 'MyANSG', 'Gestion RH']);
    expect(noms('#labs app-carte-projet h3')).toEqual(['Lab Active Directory']);
  });

  it('un lab sans capture montre son schéma de principe, décrit pour les lecteurs d’écran', () => {
    const svg = racine.querySelector('#labs app-schema svg[role="img"]');
    expect(svg?.getAttribute('aria-label')).toContain('Contrôleur de domaine');
  });

  it('le filtre par technologie ne garde que les projets concernés, « Tous » les rend', async () => {
    const boutons = () => Array.from(racine.querySelectorAll<HTMLButtonElement>('#projets button'));
    const filtre = boutons()[1];
    const attendus = PROJETS.filter((p) => p.type === 'production' && p.stack.includes(filtre.textContent!.trim()));
    filtre.click();
    await TestBed.inject(ApplicationRef).whenStable();
    expect(filtre.getAttribute('aria-pressed')).toBe('true');
    expect(noms('#projets app-carte-projet h3')).toEqual(attendus.map((p) => p.nom));
    boutons()[0].click();
    await TestBed.inject(ApplicationRef).whenStable();
    expect(noms('#projets app-carte-projet h3').length).toBe(3);
  });

  it('le schéma du hero passe du réseau à l’hébergement', async () => {
    const hero = racine.querySelector('app-hero')!;
    const description = () => hero.querySelector('svg[role="img"]')!.getAttribute('aria-label');
    expect(description()).toContain('Cœur MikroTik');
    hero.querySelectorAll<HTMLButtonElement>('button')[1].click();
    await TestBed.inject(ApplicationRef).whenStable();
    expect(description()).toContain('nginx');
  });

  it('les projets sans lien n\'ont pas de « Voir le site »', () => {
    const sansLien = PROJETS.filter((p) => p.lien === null);
    expect(sansLien.map((p) => p.slug)).toContain('gestion-rh');
    sansLien.forEach((p) => expect(carte(p.slug)?.querySelector('a[href^="https://"]')).toBeNull());
    expect(carte('aga')?.querySelector('a[href="https://aga-plus.com"]')).not.toBeNull();
  });

  it('domaines : une preuve par projet connu, les slugs inconnus sont ignorés', () => {
    const preuves = Array.from(racine.querySelectorAll('#domaines a')).map((a) => a.getAttribute('href'));
    expect(preuves).toEqual(['/projets/aga', '/projets/lab-active-directory', '/projets/aga']);
  });

  it('aucun numéro de téléphone dans le rendu', () => {
    expect(racine.textContent).not.toMatch(/\+224|626\s?33/);
    expect(racine.innerHTML).not.toMatch(/\+224|626\s?33/);
  });

  it('les liens externes s\'ouvrent dans un nouvel onglet en sécurité', () => {
    const externes = racine.querySelectorAll('a[target="_blank"]');
    expect(externes.length).toBeGreaterThan(0);
    externes.forEach((a) => expect(a.getAttribute('rel')).toContain('noopener'));
  });

  it('chaque section ciblée par une ancre reçoit le focus (tabindex -1)', () => {
    ['a-propos', 'domaines', 'parcours', 'projets', 'ce-site', 'labs', 'formation', 'contact'].forEach((id) =>
      expect(racine.querySelector(`section#${id}`)?.getAttribute('tabindex')).toBe('-1'),
    );
  });

  it('expérience et formations sont séparées, aucune formation présentée comme certification obtenue', () => {
    expect(noms('#parcours h3').length).toBe(1);
    expect(noms('#formation h3')).toEqual(['Formations', 'Formations complémentaires']);
    expect(racine.querySelectorAll('#formation h4').length).toBe(2);
    expect(racine.querySelector('#formation')!.textContent).toContain('préparation aux certifications');
  });

  it('les liens de contact ont un texte compréhensible hors contexte', () => {
    const contact = racine.querySelector('#contact')!;
    // Texte lu par un lecteur d'écran : sans les étiquettes décoratives (aria-hidden).
    const nomAccessible = (a: Element | null) => {
      const copie = a!.cloneNode(true) as Element;
      copie.querySelectorAll('[aria-hidden="true"]').forEach((e) => e.remove());
      return copie.textContent?.trim();
    };
    expect(nomAccessible(contact.querySelector(`a[href="${PROFIL.linkedin}"]`))).toBe('Profil LinkedIn (nouvel onglet)');
    expect(nomAccessible(contact.querySelector('a[href="/api/cv"]'))).toBe('Télécharger le CV (PDF)');
  });

  it('remet la description par défaut (après une page projet) et pose les og:*', () => {
    const meta = TestBed.inject(Meta);
    expect(meta.getTag('name="description"')?.content).toBe(DESCRIPTION_ACCUEIL);
    expect(meta.getTag('property="og:description"')?.content).toBe(DESCRIPTION_ACCUEIL);
    expect(meta.getTag('property="og:title"')?.content).toBe('Pepe Raymond Lamah — Administrateur Systèmes et Réseaux');
  });

  it("Ce site décrit le rendu serveur, l'API et PostgreSQL", () => {
    const texte = racine.querySelector('#ce-site')!.textContent;
    expect(texte).toContain('rendu serveur');
    expect(texte).toContain('Spring Boot');
    expect(texte).toContain('PostgreSQL');
    expect(texte).toContain('sauvegard');
    expect(texte).not.toContain('statique');
  });

  it('le schéma « Ce site » a un titre et une description accessibles', () => {
    const svg = racine.querySelector('#ce-site svg[role="img"]')!;
    expect(svg.getAttribute('aria-labelledby')).toBe('schema-ce-site');
    expect(svg.getAttribute('aria-describedby')).toBe('schema-ce-site-desc');
    expect(svg.querySelector('title')?.textContent).toContain('GitHub Actions');
    expect(svg.querySelector('title')?.textContent).toContain('PostgreSQL');
    expect(svg.querySelector('desc')?.textContent).toContain('Spring Boot');
  });
});

describe('Accueil sans API', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('API en erreur : « Indisponible » et statut 503', async () => {
    const reponse: ResponseInit = {};
    const racine = await servir(configurer(reponse), { ...API, '/api/public/projets': new ErreurApi(500) });
    expect(racine.textContent).toContain('Le site est momentanément indisponible. Réessayez dans quelques minutes.');
    expect(racine.querySelector('app-carte-projet')).toBeNull();
    expect(reponse.status).toBe(503);
  });

  it('pendant le chargement : rien, ni contenu ni erreur', async () => {
    const fixture = configurer();
    fixture.detectChanges();
    const racine = fixture.nativeElement as HTMLElement;
    expect(racine.textContent?.trim()).toBe('');
  });
});
